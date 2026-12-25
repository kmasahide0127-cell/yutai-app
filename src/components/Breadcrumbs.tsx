"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ARTICLES } from "@/lib/articles";
import { GUIDES } from "@/lib/guides";
import { EXPENSE_SLUGS } from "@/lib/expense-slugs";
import { BENEFIT_KINDS } from "@/lib/benefit-kinds";
import { BUDGET_BANDS } from "@/lib/budget-bands";
import { BRAND_PAGE_SLUGS } from "@/lib/landing-slugs";
import { siteConfig } from "@/config/site";
import { serializeJsonLd } from "@/lib/utils";

// 静的な階層の表示名。動的なページ(銘柄・記事・ガイド・出費カテゴリ)は下の resolve で名前を引く。
const SEGMENT_LABELS: Record<string, string> = {
  onboarding: "生活から診断",
  results: "診断結果",
  expense: "出費カテゴリ",
  search: "商品名で探す",
  experiences: "体験から探す",
  stocks: "銘柄一覧",
  articles: "データ分析記事",
  guide: "ガイド",
  method: "算出方法",
  changelog: "更新履歴",
  about: "このサイトについて",
  contact: "お問い合わせ",
  terms: "利用規約",
  privacy: "プライバシーポリシー",
  lifestyle: "生活スタイル",
  "model-cases": "モデルケース",
  months: "権利確定月",
  budget: "予算帯",
  types: "優待の種類",
  calendar: "権利付最終日カレンダー",
  brands: "ブランド",
  my: "マイ優待",
  swipe: "カードで仕分ける",
};

function labelOf(parent: string | undefined, segment: string): string {
  if (parent === "articles") return ARTICLES.find((a) => a.slug === segment)?.title ?? segment;
  if (parent === "guide") return GUIDES.find((g) => g.slug === segment)?.title ?? segment;
  if (parent === "expense") {
    return Object.entries(EXPENSE_SLUGS).find(([, slug]) => slug === segment)?.[0] ?? segment;
  }
  if (parent === "stocks") return `${segment}`;
  if (parent === "months") return `${segment}月`;
  if (parent === "budget") return BUDGET_BANDS.find((b) => b.key === segment)?.label ?? segment;
  if (parent === "types") return BENEFIT_KINDS.find((k) => k.key === segment)?.label ?? segment;
  if (parent === "brands") return BRAND_PAGE_SLUGS.find((b) => b.slug === segment)?.brand ?? segment;
  if (parent === "calendar") {
    const [y, m] = segment.split("-");
    return `${y}年${Number(m)}月`;
  }
  return SEGMENT_LABELS[segment] ?? segment;
}

/** 全ページ共通のパンくず(トップ以外)。BreadcrumbList の JSON-LD も同時に出す */
export function Breadcrumbs() {
  const pathname = usePathname() ?? "/";
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;

  const items = [{ name: "トップ", href: "/" }];
  segments.forEach((seg, i) => {
    items.push({ name: labelOf(segments[i - 1], decodeURIComponent(seg)), href: "/" + segments.slice(0, i + 1).join("/") });
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${siteConfig.url}${it.href === "/" ? "" : it.href}`,
    })),
  };

  return (
    <nav aria-label="パンくずリスト" className="mx-auto max-w-2xl px-4 pt-3 text-xs text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {items.map((it, i) => (
          <li key={it.href} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <span aria-hidden="true">›</span>}
            {i === items.length - 1 ? (
              <span aria-current="page" className="truncate max-w-[16rem]">{it.name}</span>
            ) : (
              <Link href={it.href} className="hover:underline">{it.name}</Link>
            )}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
    </nav>
  );
}
