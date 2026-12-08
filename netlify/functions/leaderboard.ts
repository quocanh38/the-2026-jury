import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import type { JudgeKey } from "../../src/types";

const JUDGE_META: Record<JudgeKey, { name: string; role: string }> = {
  claude: { name: "Claude", role: "The Empathetic Mentor" },
  openai: { name: "GPT", role: "The Brutal Roast Critic" },
  gemini: { name: "Gemini", role: "The 2027 Oracle" },
};

export default async (req: Request) => {
  if (req.method !== "GET") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const db = getDatabase();

    const [totalsRow] = await db.sql<{ reviews_count: string; votes_count: string }>`
      SELECT
        (SELECT COUNT(*)::text FROM reviews) AS reviews_count,
        (SELECT COUNT(*)::text FROM votes) AS votes_count
    `;

    const globalVotes = await db.sql<{ judge_key: JudgeKey; count: string }>`
      SELECT judge_key, COUNT(*)::text AS count
      FROM votes
      GROUP BY judge_key
    `;

    const counts: Record<JudgeKey, number> = { claude: 0, openai: 0, gemini: 0 };
    let totalVotes = 0;
    for (const row of globalVotes) {
      const c = Number(row.count) || 0;
      counts[row.judge_key] = c;
      totalVotes += c;
    }

    const judgeStandings = (["claude", "openai", "gemini"] as JudgeKey[])
      .map((judge) => ({
        judge,
        name: JUDGE_META[judge].name,
        role: JUDGE_META[judge].role,
        votes: counts[judge],
        percentage: totalVotes > 0 ? Math.round((counts[judge] / totalVotes) * 100) : 0,
      }))
      .sort((a, b) => b.votes - a.votes);

    const reviewRows = await db.sql<{
      id: number;
      slug: string;
      display_name: string;
      handle: string | null;
      source_type: "github" | "netlify" | "manual" | "demo";
      archetype: string;
      tagline: string;
      overall_score: number;
      input_stats: Record<string, unknown>;
      verdicts: Record<string, unknown>;
      debate_line: string;
      is_featured: boolean;
      created_at: string;
      claude_votes: string;
      openai_votes: string;
      gemini_votes: string;
    }>`
      SELECT
        r.id, r.slug, r.display_name, r.handle, r.source_type, r.archetype,
        r.tagline, r.overall_score, r.input_stats, r.verdicts, r.debate_line,
        r.is_featured, r.created_at,
        COALESCE(SUM(CASE WHEN v.judge_key = 'claude' THEN 1 ELSE 0 END), 0)::text AS claude_votes,
        COALESCE(SUM(CASE WHEN v.judge_key = 'openai' THEN 1 ELSE 0 END), 0)::text AS openai_votes,
        COALESCE(SUM(CASE WHEN v.judge_key = 'gemini' THEN 1 ELSE 0 END), 0)::text AS gemini_votes
      FROM reviews r
      LEFT JOIN votes v ON v.review_id = r.id
      GROUP BY r.id
      ORDER BY r.is_featured DESC, r.created_at DESC
      LIMIT 15
    `;

    const mapped = reviewRows.map((row) => {
      const c = Number(row.claude_votes) || 0;
      const o = Number(row.openai_votes) || 0;
      const g = Number(row.gemini_votes) || 0;
      return {
        id: row.id,
        slug: row.slug,
        displayName: row.display_name,
        handle: row.handle,
        sourceType: row.source_type,
        archetype: row.archetype,
        tagline: row.tagline,
        overallScore: row.overall_score,
        inputStats: row.input_stats,
        verdicts: row.verdicts,
        debateLine: row.debate_line,
        isFeatured: row.is_featured,
        createdAt: row.created_at,
        votes: { claude: c, openai: o, gemini: g, total: c + o + g },
      };
    });

    return Response.json({
      totals: {
        reviews: Number(totalsRow?.reviews_count) || 0,
        votes: Number(totalsRow?.votes_count) || 0,
      },
      judgeStandings,
      featured: mapped.filter((r) => r.isFeatured),
      recent: mapped.filter((r) => !r.isFeatured).slice(0, 8),
    });
  } catch (err) {
    return Response.json(
      { error: `Failed to load leaderboard: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
};

export const config: Config = { path: "/api/leaderboard", method: "GET" };
