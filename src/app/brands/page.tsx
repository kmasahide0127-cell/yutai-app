import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { LandingStockList } from "@/components/landing/LandingView";
import { siteConfig } from "@/config/site";
import { buildBrandPages } from "@/lib/landing-data";
import { buildPageMetadata } from "@/lib/seo";
import { serializeJsonLd } from "@/lib/utils";

// ブランド別の株主優待を1ページにまとめる(各ブランドは10銘柄未満のため個別ページにしない。src/lib/landing-data.ts)
const sections = buildBrandPages();
const total = new Set(sections.flatMap((b) => b.stocks.map((y) => y.code))).size;

export const metadata: Metadata = buildPageMetadata({
  title: "ブランド別の株主優待一覧｜QUOカード・PayPay・新幹線など",
  description: `診断・商品名検索で銘柄と対応づけているブランド${sections.length}件について、関係する株主優待を見出しごとに並べています。掲載は延べ${total}銘柄で、年間優待価値の高い順です。`,
  path: "/brands",
  noindex: sections.some((b) => b.hasUnsourced),
});

export default function BrandsPage() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "ブランド別の株主優待",
    numberOfItems: sections.length,
    itemListElement: sections.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.navLabel, url: `${siteConfig.url}${b.path}` })),
  };
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <div className="mx-auto max-w-2xl space-y-8 px-4 py-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">ブランド別の株主優待</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            診断・商品名検索で銘柄と対応づけているブランドのうち、関係する銘柄が2つ以上あるもの{sections.length}件を、見出しごとにまとめています。
            説明文と件数は掲載データから数えたものです。ブランド名の対応づけは当サイトの登録によるもので、優待の利用条件は各銘柄ページと発行会社の公式情報で確認してください。
          </p>
          <nav aria-label="ブランドの目次">
            <ul className="flex flex-wrap gap-1.5">
              {sections.map((b) => (
                <li key={b.slug}>
                  <a href={`#${b.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-border px-3 text-xs text-muted-foreground hover:bg-muted/50">
                    {b.navLabel}({b.stocks.length})
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        {sections.map((b) => (
          <section key={b.slug} id={b.slug} aria-labelledby={`${b.slug}-heading`} className="scroll-mt-20 space-y-3">
            <h2 id={`${b.slug}-heading`} className="text-lg font-bold">{b.h1}({b.stocks.length}銘柄)</h2>
            <div className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
              {b.sentences.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </div>
            <LandingStockList stocks={b.stocks} />
            <p className="text-xs">
              <Link prefetch={false} href={`/search?q=${encodeURIComponent(b.navLabel)}`} className="text-primary underline">「{b.navLabel}」で商品名・ブランド名検索</Link>
            </p>
          </section>
        ))}

        <p className="border-t border-border pt-3 text-xs text-muted-foreground">
          掲載内容は情報提供を目的とした参考情報で、投資判断はご自身の責任でお願いします(<Link href="/terms" className="underline">利用規約</Link>)。
        </p>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemList) }} />
    </div>
  );
}
