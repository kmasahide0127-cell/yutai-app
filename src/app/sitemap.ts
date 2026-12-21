import { MetadataRoute } from "next";
import { DATA_LAST_UPDATED, YUTAI_LIST, hasActiveYutai, isAbolishedYutai } from "@/lib/yutai-data";
import { EXPENSE_CATEGORY_SLUGS } from "@/lib/matching";
import { siteConfig } from "@/config/site";
import { GUIDES } from "@/lib/guides";
import { allLandingPages, buildBrandPages } from "@/lib/landing-data";
import { editorialOf } from "@/lib/editorials";
import { ARTICLES } from "@/lib/articles";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.url;
  // lastmod はビルド日時ではなく、掲載データの更新日にする(データが変わっていないのに更新扱いにしない)
  const now = new Date(DATA_LAST_UPDATED);

  // /onboarding は入力画面で、サーバーが返すHTMLは「読み込み中...」のみ(状態の復元後に描画する)。
  // 本文のないページを sitemap に載せないため除外する(ページ自体は全ページのヘッダーから辿れる)。
  const corePages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/expense`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/stocks`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/search`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/experiences`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/guide`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/articles`, lastModified: new Date(ARTICLES[0].updated), changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/method`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/changelog`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const expensePages: MetadataRoute.Sitemap = Object.values(EXPENSE_CATEGORY_SLUGS).map((slug) => ({
    url: `${baseUrl}/expense/${slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  // 銘柄ページは手書き解説(editorial)がある実施中の銘柄だけ載せる。解説のない銘柄・廃止銘柄は noindex
  // (src/app/stocks/[code]/page.tsx)
  const stockPages: MetadataRoute.Sitemap = YUTAI_LIST
    .filter((y) => hasActiveYutai(y) && !isAbolishedYutai(y) && editorialOf(y.code))
    .map((yutai) => ({
      url: `${baseUrl}/stocks/${yutai.code}`,
      lastModified: new Date([yutai.priceUpdatedAt ?? yutai.lastVerified ?? DATA_LAST_UPDATED, editorialOf(yutai.code)?.updated ?? ""].sort().at(-1)!),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  const guidePages: MetadataRoute.Sitemap = GUIDES.map((g) => ({
    url: `${baseUrl}/guide/${g.slug}`,
    lastModified: new Date(g.updated),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const articlePages: MetadataRoute.Sitemap = ARTICLES.map((a) => ({
    url: `${baseUrl}/articles/${a.slug}`,
    lastModified: new Date(a.updated),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // 着地ページ(掲載データから生成)。確認元のない銘柄を含むページは noindex のため載せない。lastmod はデータ更新日
  const landingPages: MetadataRoute.Sitemap = allLandingPages()
    .filter((p) => !p.hasUnsourced)
    .map((p) => ({
      url: `${baseUrl}${p.path}`,
      lastModified: new Date(DATA_LAST_UPDATED),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

  // ブランド別は /brands の1ページ(個別URLは301で統合済み)。noindex 条件は着地ページと同じ
  if (!buildBrandPages().some((b) => b.hasUnsourced)) {
    landingPages.push({ url: `${baseUrl}/brands`, lastModified: new Date(DATA_LAST_UPDATED), changeFrequency: "weekly", priority: 0.6 });
  }

  return [...corePages, ...guidePages, ...articlePages, ...expensePages, ...landingPages, ...stockPages];
}

// output: "export"(Cloudflare Pages 向け静的書き出し)ではメタデータルートの静的指定が必須
export const dynamic = "force-static";
