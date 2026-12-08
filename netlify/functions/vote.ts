import crypto from "crypto";
import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import type { JudgeKey } from "../../src/types";

interface VoteBody {
  slug: string;
  judgeKey: JudgeKey;
  voterId?: string;
}

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const body = (await req.json().catch(() => null)) as VoteBody | null;
  if (!body?.slug || !["claude", "openai", "gemini"].includes(body.judgeKey)) {
    return Response.json({ error: "Invalid vote payload" }, { status: 400 });
  }

  const rawVoter =
    body.voterId ||
    `${context.ip || req.headers.get("x-nf-client-connection-ip") || "anon"}:${req.headers.get("user-agent") || ""}`;
  const voterHash = crypto.createHash("sha256").update(rawVoter).digest("hex").slice(0, 32);

  try {
    const db = getDatabase();
    const [review] = await db.sql<{ id: number }>`
      SELECT id FROM reviews WHERE slug = ${body.slug} LIMIT 1
    `;
    if (!review) {
      return Response.json({ error: "Review not found" }, { status: 404 });
    }

    await db.sql`
      INSERT INTO votes (review_id, judge_key, voter_hash)
      VALUES (${review.id}, ${body.judgeKey}, ${voterHash})
      ON CONFLICT (review_id, voter_hash)
      DO UPDATE SET judge_key = EXCLUDED.judge_key, created_at = NOW()
    `;

    const voteRows = await db.sql<{ judge_key: JudgeKey; count: string }>`
      SELECT judge_key, COUNT(*)::text AS count
      FROM votes
      WHERE review_id = ${review.id}
      GROUP BY judge_key
    `;

    const votes = { claude: 0, openai: 0, gemini: 0, total: 0 };
    for (const v of voteRows) {
      const c = Number(v.count) || 0;
      votes[v.judge_key] = c;
      votes.total += c;
    }

    return Response.json({
      slug: body.slug,
      votedFor: body.judgeKey,
      votes,
    });
  } catch (err) {
    return Response.json(
      { error: `Failed to record vote: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
};

export const config: Config = { path: "/api/vote", method: "POST" };
