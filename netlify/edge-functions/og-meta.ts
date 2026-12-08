import type { Config, Context } from "@netlify/edge-functions";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export default async (request: Request, context: Context) => {
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const url = new URL(request.url);
  const match = url.pathname.match(/^\/r\/([a-zA-Z0-9_-]+)/);
  if (!match) {
    return response;
  }

  const slug = match[1];
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const apiRes = await fetch(`${url.origin}/api/reviews/${encodeURIComponent(slug)}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!apiRes.ok) {
      return response;
    }

    const review = (await apiRes.json()) as {
      displayName: string;
      archetype: string;
      overallScore: number;
      tagline: string;
    };

    const title = escapeHtml(
      `${review.displayName} is "${review.archetype}" (${review.overallScore}/100) — The 2026 Jury`
    );
    const description = escapeHtml(
      `${review.tagline} — Claude mentored, GPT roasted, Gemini predicted 2027. Vote which AI nailed it.`
    );

    const html = await response.text();
    const updated = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
      .replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${title}" />`
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${description}" />`
      )
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${description}" />\n    <meta name="twitter:card" content="summary_large_image" />\n    <meta name="twitter:title" content="${title}" />\n    <meta name="twitter:description" content="${description}" />`
      );

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return new Response(updated, {
      status: response.status,
      headers,
    });
  } catch {
    clearTimeout(timeoutId);
    return response;
  }
};

export const config: Config = {
  path: "/r/*",
};
