import { site } from "@/lib/site-data";
import { getPublishedPosts } from "@/lib/server-posts";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** Feed RSS del blog: sindacazione e scoperta automatica dei nuovi articoli. */
export async function GET(): Promise<Response> {
  const posts = (await getPublishedPosts().catch(() => [])).slice(0, 30);
  const last = posts.length ? new Date(Math.max(...posts.map((p) => p.updatedAt ?? p.createdAt))) : new Date(0);

  const items = posts
    .map((p) => {
      const url = `${site.url}/blog/${p.slug}`;
      const date = new Date(p.publishedAt ?? p.createdAt).toUTCString();
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${date}</pubDate>
      <description>${esc(p.excerpt || p.content.slice(0, 220))}</description>${(p.tags ?? []).map((t) => `\n      <category>${esc(t)}</category>`).join("")}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blog — ${esc(site.name)}</title>
    <link>${site.url}/blog</link>
    <description>Articoli e approfondimenti su marketing digitale, SEO, social media, e-commerce e sviluppo web.</description>
    <language>it-IT</language>
    <lastBuildDate>${last.toUTCString()}</lastBuildDate>
    <atom:link href="${site.url}/blog/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=1800, stale-while-revalidate=86400",
    },
  });
}
