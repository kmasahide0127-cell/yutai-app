import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { buildPageMetadata } from "@/lib/seo";
import { ARTICLES } from "@/lib/articles";
import { DATA_STATS } from "@/lib/yutai-data";

export const metadata = buildPageMetadata({
  title: "データ分析記事の一覧",
  description:
    "優待マッチの掲載データを集計し、利回り・必要投資額・権利確定月・継続保有条件・優待の種類・廃止の記録などを図表で整理した分析記事の一覧です。計算方法と出典つき。",
  path: "/articles",
});

export default function ArticlesIndexPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <div className="mx-auto max-w-2xl min-w-0 space-y-8 px-4 py-8">
        <nav className="text-xs text-muted-foreground">
          <Link href="/" className="hover:underline">トップ</Link>
          <span className="mx-2">›</span>
          <span>データ分析記事</span>
        </nav>
        <header className="space-y-2">
          <h1 className="text-2xl font-bold">データ分析記事</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            当サイトに掲載している優待実施中の{DATA_STATS.active}銘柄のデータを集計し、図表にまとめた記事です。
            数字はすべて掲載データからビルド時に計算し、各記事に計算方法と出典を付けています。
            銘柄を勧めるものではなく、優待の全体像と、数字を読むときの注意点を示す情報提供です。
          </p>
        </header>
        <ol className="space-y-3">
          {ARTICLES.map((a, i) => (
            <li key={a.slug}>
              <Link
                prefetch={false}
                href={`/articles/${a.slug}`}
                className="block rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/50"
              >
                <p className="text-xs text-muted-foreground">分析 {i + 1}</p>
                <h2 className="mt-1 text-base font-bold leading-snug">{a.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{a.description}</p>
              </Link>
            </li>
          ))}
        </ol>
        <section className="space-y-2 text-sm">
          <h2 className="text-base font-bold">あわせて読む</h2>
          <ul className="space-y-1.5">
            <li><Link href="/guide" className="text-primary underline">株主優待のガイド</Link><span className="text-xs text-muted-foreground"> — 受け取るまでの流れと条件の仕組み</span></li>
            <li><Link href="/method" className="text-primary underline">算出方法</Link><span className="text-xs text-muted-foreground"> — 年間価値・利回りの計算</span></li>
            <li><Link href="/about" className="text-primary underline">このサイトについて</Link><span className="text-xs text-muted-foreground"> — 運営者・編集方針・データの確かめ方</span></li>
          </ul>
        </section>
        <p className="border-t border-border pt-4 text-xs text-muted-foreground">
          ※ 各記事は情報提供を目的としたもので、特定の銘柄の売買を勧めるものではありません。投資判断はご自身の責任でお願いします。
        </p>
      </div>
    </div>
  );
}
