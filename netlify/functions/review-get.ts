import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

export default async (req: Request, context: Context) => {
  if (req.method !== "GET") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const slug = context.params?.slug || new URL(req.url).searchParams.get("slug");
  if (!slug) {
    return Response.json({ error: "Missing review slug" }, { status: 400 });
  }

  try {
    const db = getDatabase();
    const [row] = await db.sql<{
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
    }>`
      SELECT id, slug, display_name, handle, source_type, archetype, tagline,
             overall_score, input_stats, verdicts, debate_line, is_featured, created_at
      FROM reviews
      WHERE slug = ${slug}
      LIMIT 1
    `;

    if (!row) {
      return Response.json({ error: "Review not found" }, { status: 404 });
    }

    const voteRows = await db.sql<{ judge_key: "claude" | "openai" | "gemini"; count: string }>`
      SELECT judge_key, COUNT(*)::text AS count
      FROM votes
      WHERE review_id = ${row.id}
      GROUP BY judge_key
    `;

    const votes = { claude: 0, openai: 0, gemini: 0, total: 0 };
    for (const v of voteRows) {
      const c = Number(v.count) || 0;
      votes[v.judge_key] = c;
      votes.total += c;
    }

    return Response.json({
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
      votes,
    });
  } catch (err) {
    return Response.json(
      { error: `Failed to fetch review: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
};

export const config: Config = { path: "/api/reviews/:slug", method: "GET" };
