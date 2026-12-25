import Link from "next/link";
import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { AppHeader } from "@/components/AppHeader";
import { DATA_LAST_UPDATED, DATA_STATS, YUTAI_LIST, isAnnualizedYutai } from "@/lib/yutai-data";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_SLUGS } from "@/lib/matching";
import { ogImageFor } from "@/lib/seo";
import { siteConfig } from "@/config/site";
import { GUIDES } from "@/lib/guides";
import { LandingLinks } from "@/components/landing/LandingLinks";
import { buildCalendarPages, calendarMonths } from "@/lib/landing-data";
import { CHANGELOG } from "@/lib/changelog-data";
import { ARTICLES } from "@/lib/articles";
import { MODEL_CASES, runModelCase } from "@/lib/model-cases";

export const metadata: Metadata = {
  title: { absolute: "優待マッチ - 生活逆引き型 株主優待マッチング" },
  description: "毎月の外食・通信費・交通費などの出費から、実生活で使える株主優待銘柄を提案。個人開発の情報提供サービスです。",
  alternates: {
    canonical: siteConfig.url,
  },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: siteConfig.name,
    title: "優待マッチ - 生活逆引き型 株主優待マッチング",
    description: "毎月の外食・通信費・交通費などの出費から、実生活で使える株主優待銘柄を提案。個人開発の情報提供サービスです。",
    url: siteConfig.url,
    images: [ogImageFor("/")],
  },
  twitter: { card: "summary_large_image", images: [ogImageFor("/").url] },
};

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}

// 「掲載データの作り方」の導線。数字の根拠となる解説ページへ回遊できるようにする
const GUIDE_LINKS = [
  {
    href: "/method#annual-value",
    title: "年間優待価値の算出方法",
    body: "金額が書かれた優待券の扱いと、割引券・カタログ・招待券など金額の記載がない優待を円に換算するルール。",
  },
  {
    href: "/method#first-receipt",
    title: "初回受取見込みの計算",
    body: "権利付最終日と継続保有条件から、今から購入した場合に最初に受け取れる時期を求める方法。",
  },
  {
    href: "/method#quality",
    title: "「検証済み」と「参考情報」の区分",
    body: "企業IR・適時開示で内容を確認した銘柄と、証券会社の優待ページで照合した銘柄の違い。",
  },
  {
    href: "/changelog",
    title: "更新履歴",
    body: "優待の新設・変更・廃止、上場廃止、掲載データの照合と更新の記録。",
  },
] as const;

const MONTH_LABELS = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];

/** 月ごとの権利確定銘柄数(複数月に確定する銘柄は各月で数える) */
function buildMonthCounts(): number[] {
  return MONTH_LABELS.map((_, i) => YUTAI_LIST.filter((y) => isAnnualizedYutai(y) && y.rightsMonths.includes(i + 1)).length);
}

/** 診断結果の見本。モデルケースの先頭1件を、ビルド時に掲載データから計算する */
function buildSampleResult() {
  return runModelCase(MODEL_CASES[0]);
}

const ENTRANCES = [
  { href: "/onboarding", emoji: "🧾", title: "生活費から", body: "毎月の出費カテゴリと予算から、年間の優待カレンダーを組み立てます。" },
  { href: "/search", emoji: "🔎", title: "商品名から", body: "欲しい商品・ブランド名から、関係する優待の候補を逆引きします。" },
  { href: "/experiences", emoji: "🎐", title: "体験から", body: "クルーズ・温泉旅館・ゴルフなど、したい体験から探します。" },
  { href: "/stocks", emoji: "🧮", title: "条件で絞る", body: "予算・株数・権利確定月・継続保有条件で全銘柄を絞り込みます。" },
] as const;

const FAQ_ITEMS = [
  {
    q: "登録・ログインは必要ですか？",
    a: "不要です。ブラウザのみで動作し、メールアドレスなどの個人情報の登録は一切不要です。",
  },
  {
    q: "株主優待とはなんですか？",
    a: "企業が株主に対して自社製品・サービスを提供する制度です。一定数の株を保有することが条件で、権利確定月に保有していると翌2〜3ヶ月後に優待を受け取れます。",
  },
  {
    q: "情報は最新ですか？",
    a: `掲載データの取得基準日は${formatDate(DATA_LAST_UPDATED)}です。優待内容は企業の判断により変更・廃止されることがあります。最新情報は必ず各企業のIRページでご確認ください。`,
  },
  {
    q: "このサービスは投資推奨ですか？",
    a: "いいえ。本サービスは情報提供のみを目的としており、個別銘柄の売買推奨・目標株価の提示は行いません。詳しくはページ下部の「重要な注意事項」をご覧ください。",
  },
  {
    q: "どんな情報を入力すればいいですか？",
    a: "毎月の出費カテゴリ(外食、通信費など)と、今年度優待に充てられる目安の予算を選ぶだけです。氏名・住所・メールアドレス等の個人情報は一切不要です。",
  },
];

export default function Home() {
  const monthCounts = buildMonthCounts();
  const maxCount = Math.max(...monthCounts);
  const sample = buildSampleResult();
  // 今月・来月の権利付最終日(カレンダー着地ページの先頭2か月)
  const upcoming = buildCalendarPages().slice(0, 2);
  // 銘柄に紐づく最近の制度変更(新設・変更・廃止。データ修正は除く。新しい順に4件)
  const recentChanges = CHANGELOG.filter((c) => c.code !== "" && ["新設", "変更", "廃止", "上場廃止"].includes(c.kind)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <AppHeader />

      {/* ── 1. ヒーロー: 診断結果の見本 + 4つの入口 ── */}
      <section className="w-full max-w-2xl mx-auto px-4 pt-10 pb-6 space-y-5" aria-labelledby="hero-heading">
        <header className="space-y-2">
          <h1 id="hero-heading" className="text-3xl font-bold tracking-tight">優待マッチ</h1>
          <p className="text-base text-muted-foreground">
            毎月の出費や欲しい商品から、生活で使える株主優待の候補を探せます(生活逆引き型)。
          </p>
        </header>

        <div className="rounded-xl border border-border bg-card p-4 space-y-2" aria-label="診断結果の見本">
          <p className="text-xs font-medium text-muted-foreground">診断結果の見本: {sample.input.label}</p>
          <p className="text-sm tabular-nums">
            {sample.picks.length}銘柄を組み合わせ、{sample.coveredMonths.length}か月に権利確定。
            必要投資額の合計 {sample.totalInvestment.toLocaleString("ja-JP")}円 / 年間優待価値の合計 {sample.totalAnnualValue.toLocaleString("ja-JP")}円相当({sample.yieldPercent}%)
          </p>
          <p className="text-xs text-muted-foreground">
            掲載データから自動で計算した例です。結果は入力内容によって変わります(参考情報)。
            <Link href="/model-cases" className="ml-1 text-primary underline">ほかの例を見る</Link>
          </p>
        </div>

        <Link href="/swipe" className="block rounded-xl border border-primary/40 bg-primary/5 p-4 transition-colors hover:bg-primary/10">
          <p className="text-sm font-semibold"><span aria-hidden="true">🃏 </span>カードで仕分ける</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">よく行く店と予算を選び、優待を1枚ずつ「気になる／見送り」に分けます。</p>
        </Link>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="探し方を選ぶ">
          {ENTRANCES.map(({ href, emoji, title, body }) => (
            <li key={href}>
              <Link href={href} className="block h-full rounded-xl border border-border bg-card p-4 hover:bg-muted/50 transition-colors">
                <p className="font-semibold text-sm"><span aria-hidden="true">{emoji} </span>{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{body}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          データ最終更新: {formatDate(DATA_LAST_UPDATED)} / 優待実施中{DATA_STATS.active}銘柄(うち検証済み{DATA_STATS.activeVerified}銘柄)
        </p>
      </section>

      <div className="w-full max-w-2xl mx-auto px-4 pb-16 space-y-12">
        {/* ── 2. 優待マッチとは・特徴・使い方(1ブロックに統合) ── */}
        <section aria-labelledby="about-heading" className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 id="about-heading" className="text-lg font-bold">優待マッチとは</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            毎月の生活費から、それに使える株主優待を<strong className="text-foreground">逆引きで探せる</strong>情報提供サービスです。
            優待を起点にせず、普段使うブランド・サービスから出発します。個人開発で運営しており、登録やログインは不要です。
          </p>
          <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
            <li>生活費・商品名・体験のどこからでも探せます</li>
            <li>優待実施中{DATA_STATS.active}銘柄のうち{DATA_STATS.activeVerified}銘柄は企業IR・適時開示で確認した「検証済み」、{DATA_STATS.activeReference}銘柄は証券会社の優待ページで照合した「参考情報」です</li>
            <li>入力内容はブラウザ内にだけ保存し、サーバーには送りません</li>
          </ul>
          <ol className="space-y-1.5 text-sm text-muted-foreground list-decimal pl-5">
            <li>出費カテゴリを選ぶ(全{EXPENSE_CATEGORIES.length}種)</li>
            <li>今年度の予算の目安と世帯構成を入力する</li>
            <li>権利確定月が分散する組み合わせの候補を確認する</li>
          </ol>
          <Link href="/onboarding" className={buttonVariants({ size: "sm" })}>診断を始める(無料)</Link>
        </section>

        {/* ── 2.5 近い権利付最終日・最近の変更(再訪の目安になる時事情報。ビルド時点の計算) ── */}
        <section aria-labelledby="upcoming-heading" className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <h2 id="upcoming-heading" className="text-base font-bold">次の権利付最終日</h2>
            {upcoming.map((c) => (
              <p key={c.slug} className="text-sm">
                <Link href={c.path} className="text-primary underline">{c.navLabel}</Link>
                <span className="text-muted-foreground">: {c.sentences[0].replace(/^.*権利付最終日は、/, "").replace(/です.*$/, "")}・{c.stocks.length}銘柄</span>
              </p>
            ))}
            <p className="text-xs text-muted-foreground">掲載時点の計算です。売買を急ぐ必要はありません。</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <h2 className="text-base font-bold">最近反映した優待の新設・変更・廃止</h2>
            <ul className="space-y-1.5 text-sm">
              {recentChanges.map((c) => (
                <li key={`${c.date}-${c.code}-${c.kind}`}>
                  <span className="text-xs text-muted-foreground tabular-nums">{c.date}</span>{" "}
                  {c.hasPage && c.code ? (
                    <Link href={`/stocks/${c.code}`} className="underline-offset-2 hover:underline">{c.name}</Link>
                  ) : (
                    c.name
                  )}
                  <span className="text-muted-foreground">({c.kind})</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">日付は当サイトのデータに反映した日です。<Link href="/changelog" className="text-primary underline">更新履歴をすべて見る</Link></p>
          </div>
        </section>

        {/* ── 3. 月別の銘柄数(棒グラフ) ── */}
        <section aria-labelledby="calendar-heading">
          <h2 id="calendar-heading" className="text-base font-bold mb-1">権利確定月ごとの銘柄数</h2>
          <p className="text-xs text-muted-foreground mb-3">
            月をタップすると、その月に権利確定する銘柄の一覧を開けます。3月に集中する傾向があり、月ごとの銘柄数には偏りがあります(参考情報)。
          </p>
          <MonthBars counts={monthCounts} max={maxCount} />
        </section>

        <LandingLinks calendarSlugs={calendarMonths().map((m) => `${m.year}-${String(m.month).padStart(2, "0")}`)} />

        {/* ── 4. 出費カテゴリ ── */}
        <section aria-labelledby="category-heading">
          <h2 id="category-heading" className="text-base font-bold mb-3">出費カテゴリから探す</h2>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(EXPENSE_CATEGORY_SLUGS).map(([cat, slug]) => (
              <Link prefetch={false} key={slug} href={`/expense/${slug}`}
                className="inline-flex min-h-11 items-center px-3 rounded-md border border-border bg-card text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors">
                {cat}
              </Link>
            ))}
          </div>
        </section>

        {/* ── 5. 記事・ガイド ── */}
        <section aria-labelledby="articles-heading">
          <h2 id="articles-heading" className="text-base font-bold mb-2">データ分析記事とガイド</h2>
          <ul className="space-y-2">
            {ARTICLES.slice(0, 3).map((a) => (
              <li key={a.slug}>
                <Link prefetch={false} href={`/articles/${a.slug}`} className="block border border-border rounded-xl p-4 bg-card hover:bg-muted/50 transition-colors">
                  <p className="font-semibold text-sm text-primary underline mb-1">{a.title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{a.description}</p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link href="/articles" className="text-primary underline">記事の一覧(全{ARTICLES.length}本)</Link>
            <Link href="/guide" className="text-primary underline">ガイド(全{GUIDES.length}本)</Link>
            <Link href="/about" className="text-primary underline">このサイトについて</Link>
          </p>
        </section>

        {/* ── 6. FAQ・データの作り方(折りたたみ。内容はHTMLに残す) ── */}
        <section aria-labelledby="faq-heading" className="space-y-2">
          <h2 id="faq-heading" className="text-base font-bold mb-2">よくある質問・データの作り方</h2>
          {FAQ_ITEMS.map(({ q, a }) => (
            <details key={q} className="border border-border rounded-xl bg-card overflow-hidden">
              <summary className="px-4 py-3 min-h-11 text-sm font-medium cursor-pointer select-none">{q}</summary>
              <div className="px-4 pb-4 pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground leading-relaxed">{a}</p>
              </div>
            </details>
          ))}
          <details className="border border-border rounded-xl bg-card overflow-hidden">
            <summary className="px-4 py-3 min-h-11 text-sm font-medium cursor-pointer select-none">掲載データの作り方</summary>
            <ul className="grid grid-cols-1 gap-3 px-4 pb-4 pt-3 border-t border-border sm:grid-cols-2">
              {GUIDE_LINKS.map(({ href, title, body }) => (
                <li key={href}>
                  <Link prefetch={false} href={href} className="block h-full rounded-lg border border-border p-3 hover:bg-muted/50">
                    <p className="font-semibold text-sm text-primary underline mb-1">{title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{body}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </section>

        {/* ── 7. 注意事項(免責は1回。利用規約へのリンク付き) ── */}
        <section aria-labelledby="disclaimer-heading">
          <details className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-5">
            <summary className="cursor-pointer font-bold text-sm min-h-6" id="disclaimer-heading">重要な注意事項</summary>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground leading-relaxed list-disc list-inside">
              <li>本サービスは<strong className="text-foreground">情報提供のみ</strong>を目的としており、投資助言・投資勧誘にはあたりません。</li>
              <li>個別銘柄の売買推奨・目標株価の提示・将来の投資成果の保証は行いません。</li>
              <li><strong className="text-foreground">投資判断はご自身の責任</strong>で行ってください。</li>
              <li>優待情報は変更・廃止される場合があります。最新情報は各企業のIR情報をご確認ください。</li>
              <li>ユーザーデータはすべてブラウザ内に保存し、サーバーへの個人情報送信は行いません。</li>
              <li><Link href="/terms" className="text-primary underline">利用規約</Link>もご確認ください。</li>
            </ul>
          </details>
        </section>
      </div>
    </div>
  );
}

/** 月別の銘柄数の棒グラフ(インラインSVG)。各月から /months/N へ */
function MonthBars({ counts, max }: { counts: number[]; max: number }) {
  const W = 600, H = 190, top = 24, bottom = 30, barW = 32, gap = (W - 12 * barW) / 13;
  const alt = `権利確定月ごとの掲載銘柄数: ${counts.map((c, i) => `${i + 1}月${c}銘柄`).join("、")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={alt} className="w-full h-auto">
      <title>{alt}</title>
      {counts.map((c, i) => {
        const h = max > 0 ? ((H - top - bottom) * c) / max : 0;
        const x = gap + i * (barW + gap);
        const y = H - bottom - h;
        return (
          <a key={i} href={`/months/${i + 1}`}>
            <title>{`${i + 1}月に権利確定する銘柄(${c}銘柄)の一覧`}</title>
            <rect x={x - gap / 2} y={0} width={barW + gap} height={H} fill="transparent" />
            <rect x={x} y={y} width={barW} height={h} rx={3} className="fill-primary" />
            <text x={x + barW / 2} y={y - 5} textAnchor="middle" className="fill-foreground" fontSize="12">{c}</text>
            <text x={x + barW / 2} y={H - 10} textAnchor="middle" className="fill-muted-foreground" fontSize="12">{i + 1}月</text>
          </a>
        );
      })}
    </svg>
  );
}
