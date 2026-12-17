import { siteConfig } from "@/config/site";
import { ARTICLES } from "@/lib/articles";
import { CHANGELOG } from "@/lib/changelog-data";

// 更新履歴と記事の Atom フィード。静的書き出し(Cloudflare Pages)向けに force-static
export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const iso = (d: string) => `${d}T00:00:00+09:00`;

export function GET() {
  const entries = [
    ...ARTICLES.map((a) => ({
      id: `${siteConfig.url}/articles/${a.slug}`,
      title: a.title,
      url: `${siteConfig.url}/articles/${a.slug}`,
      date: a.updated,
      summary: a.description,
    })),
    ...CHANGELOG.map((c, i) => ({
      id: `${siteConfig.url}/changelog#${c.date}-${c.code || "site"}-${i}`,
      title: `${c.kind}: ${c.name}${c.code ? `(${c.code})` : ""}`,
      url: c.hasPage && c.code ? `${siteConfig.url}/stocks/${c.code}` : `${siteConfig.url}/changelog`,
      date: c.date,
      summary: c.detail,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const updated = entries[0]?.date ?? "2026-01-01";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="ja">
  <title>${esc(siteConfig.name)} 更新履歴・記事</title>
  <id>${siteConfig.url}/feed.xml</id>
  <link rel="self" type="application/atom+xml" href="${siteConfig.url}/feed.xml"/>
  <link rel="alternate" type="text/html" href="${siteConfig.url}/changelog"/>
  <updated>${iso(updated)}</updated>
${entries
  .map(
    (e) => `  <entry>
    <id>${esc(e.id)}</id>
    <title>${esc(e.title)}</title>
    <link href="${esc(e.url)}"/>
    <updated>${iso(e.date)}</updated>
    <summary>${esc(e.summary)}</summary>
  </entry>`
  )
  .join("\n")}
</feed>
`;
  return new Response(xml, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
