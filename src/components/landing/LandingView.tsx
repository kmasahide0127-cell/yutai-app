import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { siteConfig } from "@/config/site";
import { formatYieldPercent } from "@/lib/yield-display";
import { hasHoldingCondition } from "@/lib/stock-list-filters";
import { serializeJsonLd } from "@/lib/utils";
import type { LandingPage } from "@/lib/landing-data";
import { operatorNotesFor } from "@/lib/operator-notes";

type Sibling = { href: string; label: string };

/** 着地ページ共通の本文。説明文は掲載データから生成したもの。免責はページに1回(利用規約リンクつき) */
export function LandingView({ page, siblings, siblingsTitle }: { page: LandingPage; siblings: Sibling[]; siblingsTitle: string }) {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: page.h1,
    numberOfItems: page.stocks.length,
    itemListElement: page.stocks.map((y, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${y.name}(${y.code})`,
      url: `${siteConfig.url}/stocks/${y.code}`,
    })),
  };
  const notes = operatorNotesFor(page.kind, page.path);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
        <h1 className="text-2xl font-bold">{page.h1}</h1>
        <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          {page.sentences.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </div>

        {/* 運営者メモ(運営者が書く欄。データ由来の説明文とは分けて表示し、未記入なら出さない) */}
        {notes.length > 0 && (
          <section aria-labelledby="operator-note-heading" className="space-y-2 rounded-lg border border-border bg-card p-4">
            <h2 id="operator-note-heading" className="text-sm font-bold">運営者メモ</h2>
            <div className="space-y-2 text-sm leading-relaxed">
              {notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
            </div>
          </section>
        )}

        <nav aria-label={siblingsTitle} className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">{siblingsTitle}</p>
          <ul className="flex flex-wrap gap-1.5">
            {siblings.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={s.href === page.path ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full border px-3 text-xs ${
                    s.href === page.path ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="list-heading" className="space-y-2">
          <h2 id="list-heading" className="text-base font-bold">銘柄一覧({page.stocks.length}銘柄・年間優待価値の高い順)</h2>
          <LandingStockList stocks={page.stocks} cumDates={page.cumDates} />
          <p className="text-xs"><Link href="/stocks" className="text-primary underline">条件を組み合わせて絞り込む(銘柄一覧)</Link></p>
        </section>

        <p className="border-t border-border pt-3 text-xs text-muted-foreground">
          掲載内容は情報提供を目的とした参考情報で、投資判断はご自身の責任でお願いします(<Link href="/terms" className="underline">利用規約</Link>)。
        </p>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemList) }} />
    </div>
  );
}

/** 着地ページ・/brands 共通の銘柄カード一覧 */
export function LandingStockList({ stocks, cumDates }: { stocks: LandingPage["stocks"]; cumDates?: Map<string, string> }) {
  return (
    <ul className="space-y-2">
      {stocks.map((y) => (
        <li key={y.code}>
          <Link prefetch={false} href={`/stocks/${y.code}`} className="block rounded-lg border border-border bg-card p-3 hover:bg-muted/50">
            <p className="text-sm font-medium">
              {y.name} <span className="text-xs text-muted-foreground tabular-nums">({y.code})</span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              年間 {y.annualValue.toLocaleString("ja-JP")}円 / 利回り {formatYieldPercent(y)} / 必要投資額 {y.approxInvestment.toLocaleString("ja-JP")}円 / {y.minShares.toLocaleString("ja-JP")}株〜
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {y.rightsMonths.map((m) => `${m}月`).join("・")}確定 / {hasHoldingCondition(y) ? "継続保有条件あり" : "継続保有条件なし"}
              {cumDates?.get(y.code) ? ` / 権利付最終日 ${cumDates.get(y.code)}` : ""}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
