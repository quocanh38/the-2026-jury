import crypto from "crypto";
import process from "process";
import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";
import type { InputStats, JudgeVerdict } from "../../src/types";

interface ReviewRequest {
  displayName: string;
  handle?: string | null;
  sourceType: "github" | "netlify" | "manual";
  summary: string;
  inputStats?: InputStats;
}

const CLAUDE_MODEL = "claude-sonnet-5-5";
const OPENAI_MODEL = "gpt-6-luna";
const GEMINI_MODEL = "gemini-3.8-flash";

// Simple in-memory per-instance rate limiter + Postgres-backed global daily cap
const recentRequests = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 4;
const DAILY_REVIEW_CAP = Math.max(1, Number(process.env.DAILY_REVIEW_CAP) || 50);

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const hits = (recentRequests.get(key) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (hits.length >= RATE_LIMIT_MAX) return true;
  hits.push(now);
  recentRequests.set(key, hits);
  return false;
}

function extractJson<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("No JSON object found in model output");
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
}

function clampScore(n: unknown, fallback = 85): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(40, Math.min(100, Math.round(num)));
}

function makeSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24) || "builder";
  const rand = crypto.randomBytes(3).toString("hex");
  return `${base}-${rand}`;
}

async function callClaude(summary: string): Promise<JudgeVerdict> {
  const start = Date.now();
  const anthropic = new Anthropic(); // Netlify AI Gateway injects ANTHROPIC_API_KEY & ANTHROPIC_BASE_URL
  const msg = await anthropic.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 550,
    system:
      "You are Claude, 'The Empathetic Mentor' on The 2026 Jury — a playful, insightful year-in-review awards panel for builders. Respond ONLY with valid JSON, no markdown.",
    messages: [
      {
        role: "user",
        content: `Review this builder's 2026 and celebrate their hidden craft, resilience, and momentum.
Return JSON with keys:
- "score": integer 60-99
- "headline": punchy 6-12 word headline
- "verdict": warm, specific 2-3 sentence reflection referencing their actual details
- "highlight": 1 sentence naming their best underrated win
- "advice": 1 grounded sentence of advice for 2027

Builder 2026 dossier:
${summary}`,
      },
    ],
  });

  const text = msg.content
    .filter((b) => b.type === "text")
    .map((b) => ("text" in b ? b.text : ""))
    .join("\n");
  const parsed = extractJson<{
    score: number;
    headline: string;
    verdict: string;
    highlight: string;
    advice: string;
  }>(text);

  return {
    judge: "claude",
    name: "Claude",
    role: "The Empathetic Mentor",
    model: CLAUDE_MODEL,
    score: clampScore(parsed.score, 90),
    headline: parsed.headline || "Quiet momentum that compounds.",
    verdict: parsed.verdict || "You showed up consistently and turned ideas into real shipped work.",
    highlight: parsed.highlight || "Finishing and shipping despite the noise.",
    advice: parsed.advice || "Double down on your strongest thread in 2027.",
    latencyMs: Date.now() - start,
  };
}

async function callOpenAI(summary: string): Promise<JudgeVerdict> {
  const start = Date.now();
  const openai = new OpenAI(); // Netlify AI Gateway injects OPENAI_API_KEY & OPENAI_BASE_URL
  const completion = await openai.chat.completions.create({
    model: OPENAI_MODEL,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are GPT, 'The Brutal Roast Critic' on The 2026 Jury — witty, sharp, affectionate comedy-roast style (never cruel or offensive) for builders. Respond ONLY with valid JSON.",
      },
      {
        role: "user",
        content: `Roast this builder's 2026 affectionately based on their actual projects/habits.
Return JSON with keys:
- "score": integer 55-96
- "headline": hilarious 6-12 word roast headline
- "verdict": witty 2-3 sentence roast referencing their actual details
- "highlight": 1 sentence "Roast of the year: ..."
- "advice": 1 cheeky but genuinely useful sentence for 2027

Builder 2026 dossier:
${summary}`,
      },
    ],
  });

  const text = completion.choices[0]?.message?.content || "{}";
  const parsed = extractJson<{
    score: number;
    headline: string;
    verdict: string;
    highlight: string;
    advice: string;
  }>(text);

  return {
    judge: "openai",
    name: "GPT",
    role: "The Brutal Roast Critic",
    model: OPENAI_MODEL,
    score: clampScore(parsed.score, 82),
    headline: parsed.headline || "High velocity, suspiciously allergic to marketing.",
    verdict: parsed.verdict || "You shipped fast enough to outrun your own documentation.",
    highlight: parsed.highlight || "Roast of the year: starting a new repo before closing the last tab.",
    advice: parsed.advice || "Archive three side quests before starting a new one in 2027.",
    latencyMs: Date.now() - start,
  };
}

async function callGemini(summary: string): Promise<{
  verdict: JudgeVerdict;
  archetype: string;
  tagline: string;
}> {
  const start = Date.now();
  const genAI = new GoogleGenAI({}); // Netlify AI Gateway injects GEMINI_API_KEY & GOOGLE_GEMINI_BASE_URL
  const res = await genAI.models.generateContent({
    model: GEMINI_MODEL,
    contents: `You are Gemini, 'The 2027 Oracle' on The 2026 Jury — a bold futurist awarding a Builder Archetype and 3 vivid predictions for 2027.
Return ONLY valid JSON (no markdown) with keys:
- "archetype": 2-4 word title like "The Midnight Deployer" or "The Quiet Polymath"
- "tagline": punchy 10-16 word summary of their 2026
- "score": integer 65-99
- "headline": bold 6-12 word 2027 headline
- "verdict": 2-3 sentence strategic analysis of where their trajectory is heading
- "highlight": 1 sentence "Signature edge: ..."
- "predictions": array of exactly 3 specific, fun 2027 predictions

Builder 2026 dossier:
${summary}`,
  });

  const text = res.text || "{}";
  const parsed = extractJson<{
    archetype: string;
    tagline: string;
    score: number;
    headline: string;
    verdict: string;
    highlight: string;
    predictions: string[];
  }>(text);

  return {
    archetype: parsed.archetype || "The Relentless Builder",
    tagline: parsed.tagline || "A year of shipping, learning, and sharpening your craft in public.",
    verdict: {
      judge: "gemini",
      name: "Gemini",
      role: "The 2027 Oracle",
      model: GEMINI_MODEL,
      score: clampScore(parsed.score, 90),
      headline: parsed.headline || "2027 is where your compounding bets pay off.",
      verdict: parsed.verdict || "Your 2026 stack and shipping cadence point toward a breakout year.",
      highlight: parsed.highlight || "Signature edge: turning raw curiosity into working software.",
      predictions:
        Array.isArray(parsed.predictions) && parsed.predictions.length >= 3
          ? parsed.predictions.slice(0, 3)
          : [
              "One of your 2026 side projects finds an unexpected audience in Q2 2027.",
              "You automate a workflow you used to dread every week.",
              "You ship fewer experiments—and double the impact of your flagship work.",
            ],
      latencyMs: Date.now() - start,
    },
  };
}

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const clientIp = context.ip || req.headers.get("x-nf-client-connection-ip") || "local";
  if (isRateLimited(clientIp)) {
    return Response.json(
      { error: "The jury needs a 60-second coffee break. Please try again shortly!" },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as ReviewRequest | null;
  if (!body || !body.summary || body.summary.trim().length < 15) {
    return Response.json({ error: "Please provide enough 2026 highlights to review." }, { status: 400 });
  }

  const summary = body.summary.trim().slice(0, 4000);
  const displayName = (body.displayName || "Builder").trim().slice(0, 60);
  const handle = body.handle ? body.handle.trim().slice(0, 40) : null;
  const sourceType = body.sourceType || "manual";
  const inputStats = body.inputStats || {};

  const db = getDatabase();

  // 1. Reuse existing GitHub review within 24h (0 AI Gateway credits spent)
  if (sourceType === "github" && handle) {
    try {
      const [cached] = await db.sql<{
        id: number;
        slug: string;
        display_name: string;
        handle: string | null;
        source_type: "github" | "netlify" | "manual" | "demo";
        archetype: string;
        tagline: string;
        overall_score: number;
        input_stats: InputStats;
        verdicts: { claude: JudgeVerdict; openai: JudgeVerdict; gemini: JudgeVerdict };
        debate_line: string;
        is_featured: boolean;
        created_at: string;
      }>`
        SELECT id, slug, display_name, handle, source_type, archetype, tagline,
               overall_score, input_stats, verdicts, debate_line, is_featured, created_at
        FROM reviews
        WHERE source_type = 'github'
          AND LOWER(handle) = LOWER(${handle})
          AND created_at > NOW() - INTERVAL '24 hours'
        ORDER BY created_at DESC
        LIMIT 1
      `;

      if (cached) {
        const voteRows = await db.sql<{ judge_key: "claude" | "openai" | "gemini"; count: string }>`
          SELECT judge_key, COUNT(*)::text AS count
          FROM votes
          WHERE review_id = ${cached.id}
          GROUP BY judge_key
        `;
        const votes = { claude: 0, openai: 0, gemini: 0, total: 0 };
        for (const v of voteRows) {
          const c = Number(v.count) || 0;
          votes[v.judge_key] = c;
          votes.total += c;
        }
        return Response.json(
          {
            id: cached.id,
            slug: cached.slug,
            displayName: cached.display_name,
            handle: cached.handle,
            sourceType: cached.source_type,
            archetype: cached.archetype,
            tagline: cached.tagline,
            overallScore: cached.overall_score,
            inputStats: cached.input_stats,
            verdicts: cached.verdicts,
            debateLine: cached.debate_line,
            isFeatured: cached.is_featured,
            createdAt: cached.created_at,
            votes,
            cached: true,
          },
          { status: 200 }
        );
      }
    } catch {
      // Non-fatal: continue to generation if cache lookup fails
    }
  }

  // 2. Enforce global 24h cap in Postgres to protect Netlify AI Gateway credits
  try {
    const [capRow] = await db.sql<{ count: string }>`
      SELECT COUNT(*)::text AS count
      FROM reviews
      WHERE source_type <> 'demo'
        AND created_at > NOW() - INTERVAL '24 hours'
    `;
    const todayCount = Number(capRow?.count) || 0;
    if (todayCount >= DAILY_REVIEW_CAP) {
      return Response.json(
        {
          error: `The 2026 Jury has reached today's ${DAILY_REVIEW_CAP}-review community limit to protect AI credits. Explore the featured demos and live leaderboard, or check back tomorrow!`,
        },
        { status: 429 }
      );
    }
  } catch {
    // Non-fatal: continue if cap check fails
  }

  const gatewayActive = Boolean(
    process.env.ANTHROPIC_BASE_URL ||
      process.env.OPENAI_BASE_URL ||
      process.env.GOOGLE_GEMINI_BASE_URL
  );

  if (!gatewayActive) {
    return Response.json(
      {
        error:
          "Netlify AI Gateway is not active in this environment yet. Deploy once to production on Netlify to activate gateway credentials.",
      },
      { status: 503 }
    );
  }

  const [claudeRes, openaiRes, geminiRes] = await Promise.allSettled([
    callClaude(summary),
    callOpenAI(summary),
    callGemini(summary),
  ]);

  const claudeVerdict: JudgeVerdict =
    claudeRes.status === "fulfilled"
      ? claudeRes.value
      : {
          judge: "claude",
          name: "Claude",
          role: "The Empathetic Mentor",
          model: CLAUDE_MODEL,
          score: 88,
          headline: "Steady craft beats noisy hype.",
          verdict:
            "Even without my full notes handy, your 2026 dossier shows real curiosity and follow-through. Keep building things that matter to you.",
          highlight: "Best underrated win: showing up and shipping in 2026.",
          advice: "Protect time for your favorite project in 2027.",
          fallback: true,
        };

  const openaiVerdict: JudgeVerdict =
    openaiRes.status === "fulfilled"
      ? openaiRes.value
      : {
          judge: "openai",
          name: "GPT",
          role: "The Brutal Roast Critic",
          model: OPENAI_MODEL,
          score: 81,
          headline: "Too busy shipping to let me finish roasting.",
          verdict:
            "You dodged a full roast today, which is honestly the luckiest deploy of your 2026. Still, we both know there are at least three half-finished READMEs waiting for you.",
          highlight: "Roast of the year: surviving 2026 on caffeine and hotfixes.",
          advice: "Ship the thing you have been polishing in private.",
          fallback: true,
        };

  const geminiBundle =
    geminiRes.status === "fulfilled"
      ? geminiRes.value
      : {
          archetype: "The 2026 Trailblazer",
          tagline: "Built, learned, and kept shipping through every plot twist of 2026.",
          verdict: {
            judge: "gemini" as const,
            name: "Gemini",
            role: "The 2027 Oracle",
            model: GEMINI_MODEL,
            score: 89,
            headline: "Your 2026 foundation is primed for a 2027 leap.",
            verdict:
              "Every experiment you ran this year built muscle memory that will compound fast in 2027.",
            highlight: "Signature edge: learning by shipping.",
            predictions: [
              "A project you start in Q1 2027 becomes your most-shared work yet.",
              "You simplify your stack and double your shipping speed.",
              "You inspire another builder to ship their own year in review.",
            ],
            fallback: true,
          },
        };

  if (
    claudeRes.status === "rejected" &&
    openaiRes.status === "rejected" &&
    geminiRes.status === "rejected"
  ) {
    return Response.json(
      {
        error: "All three AI judges timed out or failed to respond via Netlify AI Gateway.",
        details: {
          claude: String(claudeRes.reason),
          openai: String(openaiRes.reason),
          gemini: String(geminiRes.reason),
        },
      },
      { status: 502 }
    );
  }

  const overallScore = Math.round(
    (claudeVerdict.score + openaiVerdict.score + geminiBundle.verdict.score) / 3
  );

  const debateLine = `Claude gave ${claudeVerdict.score}/100 for craft, GPT countered with ${openaiVerdict.score}/100 and a roast, while Gemini called it ${geminiBundle.verdict.score}/100 and crowned you "${geminiBundle.archetype}".`;

  const slug = makeSlug(displayName);
  const verdicts = {
    claude: claudeVerdict,
    openai: openaiVerdict,
    gemini: geminiBundle.verdict,
  };

  try {
    const [inserted] = await db.sql<{
      id: number;
      slug: string;
      created_at: string;
    }>`
      INSERT INTO reviews (
        slug, display_name, handle, source_type, archetype, tagline,
        overall_score, input_stats, verdicts, debate_line, is_featured
      )
      VALUES (
        ${slug},
        ${displayName},
        ${handle},
        ${sourceType},
        ${geminiBundle.archetype},
        ${geminiBundle.tagline},
        ${overallScore},
        ${JSON.stringify(inputStats)}::jsonb,
        ${JSON.stringify(verdicts)}::jsonb,
        ${debateLine},
        FALSE
      )
      RETURNING id, slug, created_at
    `;

    return Response.json(
      {
        id: inserted.id,
        slug: inserted.slug,
        displayName,
        handle,
        sourceType,
        archetype: geminiBundle.archetype,
        tagline: geminiBundle.tagline,
        overallScore,
        inputStats,
        verdicts,
        debateLine,
        isFeatured: false,
        createdAt: inserted.created_at,
        votes: { claude: 0, openai: 0, gemini: 0, total: 0 },
      },
      { status: 201 }
    );
  } catch (err) {
    return Response.json(
      { error: `Database save failed: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
};

export const config: Config = { path: "/api/review", method: "POST" };
