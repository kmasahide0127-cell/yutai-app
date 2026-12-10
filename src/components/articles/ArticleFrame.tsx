import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AdSenseScript } from "@/components/common/AdSenseScript";
import { siteConfig } from "@/config/site";
import { DATA_LAST_UPDATED, DATA_STATS } from "@/lib/yutai-data";
import { ARTICLES, getArticle } from "@/lib/articles";
import { serializeJsonLd } from "@/lib/utils";
import { ARTICLE_FAQ } from "@/lib/article-faq";
import { Faq } from "./charts";

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

/** 分析記事の共通枠。本文が十分にあるページなので AdSense を読み込む */
export function ArticleFrame({ slug, children }: { slug: string; children: React.ReactNode }) {
  const a = getArticle(slug);
  const others = ARTICLES.filter((x) => x.slug !== slug).slice(0, 5);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    datePublished: a.published,
    dateModified: a.updated,
    inLanguage: "ja-JP",
    author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
    publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${siteConfig.url}/articles/${slug}` },
  };
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <AdSenseScript />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <article className="mx-auto max-w-2xl min-w-0 space-y-8 px-4 py-8">
        <nav className="text-xs text-muted-foreground">
          <Link href="/" className="hover:underline">トップ</Link>
          <span className="mx-2">›</span>
          <Link href="/articles" className="hover:underline">データ分析記事</Link>
          <span className="mx-2">›</span>
          <span>{a.title.split(" — ")[0]}</span>
        </nav>
        <header className="space-y-2">
          <h1 className="text-2xl font-bold leading-snug">{a.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{a.description}</p>
          <p className="text-xs text-muted-foreground">
            公開: {formatDate(a.published)} / 更新: {formatDate(a.updated)} / 集計対象は優待実施中の{DATA_STATS.active}銘柄を含む
            掲載データ(データ基準日 {formatDate(DATA_LAST_UPDATED)})。数値はビルド時に掲載データから計算しています。
          </p>
        </header>

        {children}

        {ARTICLE_FAQ[slug] && <Faq items={ARTICLE_FAQ[slug]} />}

        <section className="space-y-2" aria-labelledby="other-articles-heading">
          <h2 id="other-articles-heading" className="text-base font-bold">ほかのデータ分析記事</h2>
          <ul className="space-y-1.5 text-sm">
            {others.map((x) => (
              <li key={x.slug}>
                <Link prefetch={false} href={`/articles/${x.slug}`} className="text-primary underline">{x.title}</Link>
              </li>
            ))}
          </ul>
          <p className="text-xs"><Link href="/articles" className="text-primary underline">記事の一覧へ</Link> / <Link href="/guide" className="text-primary underline">ガイド</Link> / <Link href="/about" className="text-primary underline">このサイトについて</Link></p>
        </section>

        <section className="space-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
          <p>
            ※ 本記事は掲載データの集計結果を示す情報提供であり、特定の銘柄の売買を勧めるものではありません。
            記事中の銘柄は集計の例として挙げたもので、並びは証券コード順です。投資判断はご自身の責任でお願いします(<Link href="/terms" className="underline">利用規約</Link>)。
          </p>
          <p>※ 優待の内容は変更・廃止されることがあります。最新の内容は各企業のIRページで確認してください。</p>
        </section>
      </article>
    </div>
  );
}
