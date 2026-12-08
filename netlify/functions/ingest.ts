import type { Config } from "@netlify/functions";

interface IngestRequest {
  mode: "github" | "netlify" | "manual";
  username?: string;
  netlifyToken?: string;
  displayName?: string;
  notes?: string;
}

interface GitHubUser {
  login: string;
  name: string | null;
  bio: string | null;
  public_repos: number;
  followers: number;
}

interface GitHubRepo {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
  fork: boolean;
}

interface NetlifySite {
  name: string;
  url?: string;
  ssl_url?: string;
  updated_at?: string;
  published_deploy?: {
    published_at?: string;
    framework?: string;
    title?: string;
  };
}

export default async (req: Request) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const body = (await req.json().catch(() => null)) as IngestRequest | null;
  if (!body || !body.mode) {
    return Response.json({ error: "Invalid request payload" }, { status: 400 });
  }

  try {
    if (body.mode === "github") {
      const username = (body.username || "").trim().replace(/^@/, "");
      if (!username || !/^[a-zA-Z0-9-]+$/.test(username)) {
        return Response.json({ error: "Please enter a valid GitHub username." }, { status: 400 });
      }

      const headers = {
        Accept: "application/vnd.github+json",
        "User-Agent": "the-2026-jury-netlify-unwrapped",
      };

      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
        fetch(
          `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=30`,
          { headers }
        ),
      ]);

      if (!userRes.ok) {
        return Response.json(
          {
            error:
              userRes.status === 404
                ? `GitHub user "${username}" not found.`
                : `GitHub API returned ${userRes.status}. Try manual mode if rate-limited.`,
          },
          { status: userRes.status === 404 ? 404 : 502 }
        );
      }

      const user = (await userRes.json()) as GitHubUser;
      const repos = reposRes.ok ? ((await reposRes.json()) as GitHubRepo[]) : [];
      const ownRepos = repos.filter((r) => !r.fork);
      const repos2026 = ownRepos.filter((r) => (r.pushed_at || "").startsWith("2026"));
      const activeRepos = repos2026.length > 0 ? repos2026 : ownRepos.slice(0, 12);

      const langCounts = new Map<string, number>();
      for (const repo of activeRepos) {
        if (repo.language) {
          langCounts.set(repo.language, (langCounts.get(repo.language) || 0) + 1);
        }
      }
      const topLanguages = [...langCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([lang]) => lang);

      const highlights = activeRepos.slice(0, 8).map((r) => {
        const desc = r.description ? ` — ${r.description}` : "";
        const stars = r.stargazers_count > 0 ? ` (${r.stargazers_count}★)` : "";
        return `${r.name}${stars}${desc}`;
      });

      const summary = [
        `GitHub Builder: ${user.name || user.login} (@${user.login})`,
        user.bio ? `Bio: ${user.bio}` : null,
        `Public repos: ${user.public_repos}, Active in 2026: ${repos2026.length}, Followers: ${user.followers}`,
        topLanguages.length ? `Top languages: ${topLanguages.join(", ")}` : null,
        highlights.length ? `Key repositories:\n- ${highlights.join("\n- ")}` : null,
        body.notes?.trim() ? `Extra 2026 notes:\n${body.notes.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      return Response.json({
        displayName: user.name || user.login,
        handle: `@${user.login}`,
        sourceType: "github",
        inputStats: {
          repos: repos2026.length || activeRepos.length,
          topLanguages,
          highlights: highlights.slice(0, 4),
        },
        summary,
      });
    }

    if (body.mode === "netlify") {
      const token = (body.netlifyToken || "").trim();
      if (!token) {
        return Response.json(
          { error: "Paste a Netlify Personal Access Token (read-only, never stored)." },
          { status: 400 }
        );
      }

      const sitesRes = await fetch("https://api.netlify.com/api/v1/sites?per_page=25", {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": "the-2026-jury-netlify-unwrapped",
        },
      });

      if (!sitesRes.ok) {
        return Response.json(
          { error: "Could not read Netlify sites. Check that your Personal Access Token is valid." },
          { status: 401 }
        );
      }

      const sites = (await sitesRes.json()) as NetlifySite[];
      const sites2026 = sites.filter((s) =>
        (s.published_deploy?.published_at || s.updated_at || "").startsWith("2026")
      );
      const activeSites = sites2026.length > 0 ? sites2026 : sites.slice(0, 10);

      const frameworks = [
        ...new Set(
          activeSites
            .map((s) => s.published_deploy?.framework)
            .filter((f): f is string => Boolean(f))
        ),
      ].slice(0, 4);

      const highlights = activeSites.slice(0, 8).map((s) => {
        const fw = s.published_deploy?.framework ? ` [${s.published_deploy.framework}]` : "";
        const title = s.published_deploy?.title ? ` — ${s.published_deploy.title}` : "";
        return `${s.name}${fw}${title}`;
      });

      const name = (body.displayName || "").trim() || "Netlify Builder";
      const summary = [
        `Netlify Builder: ${name}`,
        `Total Netlify sites: ${sites.length}, Active in 2026: ${sites2026.length}`,
        frameworks.length ? `Frameworks shipped: ${frameworks.join(", ")}` : null,
        highlights.length ? `Shipped sites:\n- ${highlights.join("\n- ")}` : null,
        body.notes?.trim() ? `Extra 2026 notes:\n${body.notes.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      return Response.json({
        displayName: name,
        handle: null,
        sourceType: "netlify",
        inputStats: {
          deploys: activeSites.length,
          topLanguages: frameworks.length ? frameworks : ["Netlify"],
          highlights: highlights.slice(0, 4),
        },
        summary,
      });
    }

    // Manual mode
    const notes = (body.notes || "").trim();
    if (notes.length < 15) {
      return Response.json(
        { error: "Tell the jury a little more about your 2026 (at least a couple of lines)." },
        { status: 400 }
      );
    }

    const displayName = (body.displayName || "").trim() || "Anonymous Builder";
    const lines = notes
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter(Boolean);

    return Response.json({
      displayName,
      handle: null,
      sourceType: "manual",
      inputStats: {
        highlights: lines.slice(0, 4),
      },
      summary: `Builder: ${displayName}\n2026 Shipped, Read & Learned:\n${notes}`,
    });
  } catch (err) {
    return Response.json(
      { error: `Failed to gather 2026 data: ${err instanceof Error ? err.message : String(err)}` },
      { status: 500 }
    );
  }
};

export const config: Config = { path: "/api/ingest", method: "POST" };
