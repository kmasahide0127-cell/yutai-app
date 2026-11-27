import Link from "next/link";
import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { AppHeader } from "@/components/AppHeader";
import { DATA_LAST_UPDATED, DATA_STATS, YUTAI_LIST, hasActiveYutai, isAnnualizedYutai, isVerifiedYutai } from "@/lib/yutai-data";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_SLUGS } from "@/lib/matching";
import { siteConfig } from "@/config/site";
import AdUnit from "@/components/common/AdUnit";
import { ProductSearchForm } from "@/components/search/ProductSearchForm";
import { GUIDES } from "@/lib/guides";
import { MODEL_CASES, runModelCase, toSampleCalendarCase } from "@/lib/model-cases";
import type { RightsDeadlineSource } from "@/lib/rights-deadlines";
import { SampleCalendar } from "@/components/home/SampleCalendar";
import { RightsDeadlines } from "@/components/home/RightsDeadlines";
import { RecentYutaiEvents } from "@/components/home/RecentYutaiEvents";

export const metadata: Metadata = {
  title: { absolute: "優待マッチ - 生活逆引き型 株主優待マッチング" },
  description: "毎月の外食・通信費・交通費などの出費から、実生活で使える株主優待銘柄を提案。個人開発の情報提供サービスです。",
  alternates: {
    canonical: siteConfig.url,
  },
};

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}

function formatYen(value: number): string {
  return value.toLocaleString("ja-JP") + "円相当";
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

function buildCalendarData() {
  return MONTH_LABELS.map((label, i) => {
    const monthNum = i + 1;
    const matched = YUTAI_LIST.filter(
      (y) => isAnnualizedYutai(y) && y.rightsMonths.includes(monthNum)
    );
    const examples = matched
      .sort((a, b) => {
        if (isVerifiedYutai(a) && !isVerifiedYutai(b)) return -1;
        if (!isVerifiedYutai(a) && isVerifiedYutai(b)) return 1;
        return b.annualValue - a.annualValue;
      })
      .slice(0, 2);
    return { label, count: matched.length, examples };
  });
}

const FEATURES = [
  {
    title: "生活から逆引き検索",
    body: "優待ありきではなく、毎月の出費カテゴリから逆引きでマッチングします。実際に使える優待が見つかりやすいのが特徴です。",
  },
  {
    title: "商品名からの逆引き",
    body: "「ReFa が欲しい」「AR グラスが気になる」といった商品起点でも探せます。ブランドを展開する会社が非上場の場合も0件にせず、非上場である事実と、その商品を買える小売の優待を候補として表示します。",
  },
  {
    title: "体験からの提案",
    body: "クルーズ・温泉旅館・レストラン・ゴルフなど、したい体験から優待銘柄を提案します。投資可能額を入れると「届く特典」と「届かない特典」を分けて表示し、割引額の大きさと投資効率のどちらを優先するか切り替えられます。",
  },
  {
    title: `${EXPENSE_CATEGORIES.length}カテゴリ対応`,
    body: `外食・通信・旅行・美容・趣味・子育てなど、日常生活の出費カテゴリ全${EXPENSE_CATEGORIES.length}種に対応しています。`,
  },
  {
    title: `優待実施中${DATA_STATS.active}銘柄・うち${DATA_STATS.activeVerified}銘柄検証済み`,
    body: `優待を実施中の${DATA_STATS.active}銘柄を掲載。うち${DATA_STATS.activeVerified}銘柄は企業IR・適時開示で内容を確認した「検証済み」、${DATA_STATS.activeReference}銘柄は証券会社の優待ページでの照合などによる「参考情報」です。`,
  },
  {
    title: "5年・10年プランで無理なく完成",
    body: "資産に余裕がある方は急いで揃える必要はありません。株式に使ってもよい総額を入力すると、5年・10年かけて優待カレンダーを完成させる年ごとの投資計画を提案します。",
  },
];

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

/** 権利付最終日の一覧に渡す、優待実施中の銘柄(ブラウザへ渡すため表示と計算に使う項目だけ) */
function buildRightsDeadlineSources(): RightsDeadlineSource[] {
  return YUTAI_LIST.filter(hasActiveYutai).map((y) => ({
    code: y.code,
    name: y.name,
    rightsMonths: y.rightsMonths,
    hasHoldingRequirement: Boolean(y.holdingRequirement),
  }));
}

/** ビルド日(日本時間の YYYY-MM-DD)。静的 HTML の権利付最終日一覧はこの日付で作り、表示後に閲覧日で作り直す */
function buildDateJst(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(new Date());
}

export default function Home() {
  const calendarData = buildCalendarData();
  const sampleCases = MODEL_CASES.map((c) => toSampleCalendarCase(runModelCase(c)));

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <AppHeader />

      {/* ── 1. ヒーローセクション ──────────────────────────── */}
      <section className="w-full flex flex-col items-center text-center px-4 pt-16 pb-10">
        <header className="mb-6">
          <h1 className="text-4xl font-bold tracking-tight">優待マッチ</h1>
          <p className="text-base text-muted-foreground mt-2">生活逆引き型 株主優待マッチング</p>
        </header>
        <p className="text-xl text-muted-foreground max-w-md">
          あなたの生活に合う株主優待を見つけます
        </p>
        {/* 日本語が単語・助詞の途中で折れないよう、文節ごとに inline-block で区切る */}
        <p className="text-sm text-muted-foreground max-w-xl mt-2 leading-relaxed">
          <span className="inline-block">今年度の予算で組めるところから始めて、</span>
          <span className="inline-block">来年以降も少しずつ買い足しながら</span>
          <span className="inline-block">年間優待カレンダーを完成させていけます</span>
        </p>
        <div className="flex flex-col items-center gap-3 mt-8 w-full">
          <Link href="/onboarding" className={buttonVariants({ size: "lg" })}>
            始める(無料・1分)
          </Link>
          <p className="text-xs text-muted-foreground text-center mt-2">
            データ最終更新: {formatDate(DATA_LAST_UPDATED)}
          </p>
          {/* 掲載数・検証済み数の表示はここ(ヒーロー)と「サイトの特徴」の詳細説明の2か所に集約する */}
          <div className="grid grid-cols-3 gap-3 w-full max-w-lg mt-2">
            {(
              [
                { value: `${DATA_STATS.active}`, unit: "銘柄", label: "優待実施中" },
                { value: `${DATA_STATS.activeVerified}`, unit: "銘柄", label: "検証済み" },
                { value: `${EXPENSE_CATEGORIES.length}`, unit: "カテゴリ", label: "出費カテゴリ数" },
              ] as const
            ).map(({ value, unit, label }) => (
              <div key={label} className="text-center py-3 rounded-lg bg-muted/30">
                <div className="text-xl font-bold text-foreground">{value}<span className="text-xs font-normal">{unit}</span></div>
                <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 各コンテンツセクション ──────────────────────────── */}
      <div className="w-full max-w-2xl mx-auto px-4 pb-16 space-y-14">

        {/* ── 1.5 完成例カレンダー(ファーストビュー直下。何ができるかを先に見せ、説明はその後ろに置く) ── */}
        <SampleCalendar cases={sampleCases} />

        {/* ── 2. サービス紹介 ── */}
        <section aria-labelledby="service-intro-heading">
          <div className="border border-border rounded-xl p-6 bg-card space-y-4">
            <h2 id="service-intro-heading" className="text-lg font-bold text-foreground">
              優待マッチとは
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              優待マッチは、毎月の生活費からそれを削減できる株主優待を
              <strong className="text-foreground">逆引きで探せる</strong>情報提供サービスです。
              外食、日用品、通信、旅行、美容、趣味など、日常生活の出費カテゴリから検索でき、
              優待実施中の銘柄を掲載しています。掲載銘柄の一部は、企業IR・適時開示で内容を確認した「検証済み」です
              （掲載数・検証済み数はページ上部の表示をご覧ください）。
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              本サービスは個人開発で運営しています。
            </p>
          </div>
        </section>

        {/* ── 3. 使い方3ステップ ── */}
        <section aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="text-base font-bold text-foreground mb-4">
            使い方 ― 3ステップで完了
          </h2>
          <ol className="space-y-3">
            {[
              {
                step: "1",
                title: "出費カテゴリを選ぶ",
                body: "外食・通信費・旅行費など、毎月かかる出費カテゴリにチェックを入れます。",
              },
              {
                step: "2",
                title: "条件を入力する",
                body: "今年度、優待に使える予算の目安と世帯構成を選びます。個人情報の入力は不要です。",
              },
              {
                step: "3",
                title: "年間優待カレンダーを組み立てる",
                body: "予算内で権利確定月が分散する組み合わせを自動提案。今年埋まらない月は来年以降の買い足し候補として表示し、1年かけてカレンダーを完成させていけます。",
              },
            ].map(({ step, title, body }) => (
              <li key={step} className="flex gap-4 items-start p-4 rounded-xl border border-border bg-card">
                <span className="shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                  {step}
                </span>
                <div>
                  <p className="font-semibold text-sm text-foreground">{title}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 text-center">
            <Link href="/onboarding" className={buttonVariants({ variant: "outline", size: "sm" })}>
              今すぐ試してみる →
            </Link>
          </div>
        </section>

        {/* ── 3.2 権利付最終日が近い銘柄(閲覧日を起点にブラウザで再計算) ── */}
        <RightsDeadlines sources={buildRightsDeadlineSources()} buildDate={buildDateJst()} />

        {/* ── 3.3 最近の優待変更・廃止(更新履歴への導線) ── */}
        <RecentYutaiEvents limit={5} />

        {/* ── 3.5 商品名からの逆引き・体験からの提案(目的が決まっている人向けの補助導線) ── */}
        <section aria-labelledby="direct-search-heading">
          <h2 id="direct-search-heading" className="text-base font-bold text-foreground mb-4">
            目的が決まっている方はこちら
          </h2>
          <div className="space-y-4 text-left">
            <div className="space-y-2">
              <h3 className="text-sm font-bold">欲しい商品が決まっている場合</h3>
              <p className="text-xs text-muted-foreground">
                商品名・ブランド名から、関係する優待銘柄の候補を逆引きできます。
              </p>
              <ProductSearchForm />
            </div>
            <div className="space-y-2 border-t border-border pt-4">
              <h3 className="text-sm font-bold">したい体験が決まっている場合</h3>
              <p className="text-xs text-muted-foreground">
                クルーズ・温泉旅館・レストラン・ゴルフなど、したい体験から優待銘柄の候補を提案します。
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">例:</span>
                {["クルーズ", "温泉旅館", "レストラン", "ゴルフ"].map((example) => (
                  <span
                    key={example}
                    className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground whitespace-nowrap"
                  >
                    {example}
                  </span>
                ))}
              </div>
              <Link
                href="/experiences"
                className={buttonVariants({ variant: "outline", className: "w-full" })}
              >
                🎐 体験から探す
              </Link>
            </div>
          </div>
        </section>

        <AdUnit format="horizontal" className="py-2" />

        {/* ── 4. 権利確定月ごとの掲載銘柄(上部の「完成例カレンダー」と区別するため見出しを分けている) ── */}
        <section aria-labelledby="calendar-heading">
          <h2 id="calendar-heading" className="text-base font-bold text-foreground mb-1">
            権利確定月ごとの掲載銘柄
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            株主優待は権利確定月に保有していると受け取れます。月ごとの掲載銘柄数と、その月の代表例（各月2銘柄まで）を示します。
            権利確定月は3月に集中する企業が多いため、月ごとの銘柄数には偏りがあります。
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {calendarData.map(({ label, count, examples }) => (
              <div key={label} className="border border-border rounded-xl p-3 bg-card space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-foreground">{label}</span>
                  <span className="text-xs text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded-md">
                    {count}銘柄
                  </span>
                </div>
                {examples.length > 0 ? (
                  <ul className="space-y-1.5">
                    {examples.map((ex) => (
                      <li key={ex.code}>
                        <Link prefetch={false}
                          href={`/stocks/${ex.code}`}
                          className="block text-xs hover:opacity-80 transition-opacity"
                        >
                          <span className="font-medium text-foreground leading-tight">{ex.name}</span>
                          <br />
                          <span className="text-muted-foreground">年{formatYen(ex.annualValue)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">該当銘柄なし</p>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            ※ 表示は参考例です。権利確定月・優待内容は変更される場合があります。最新情報は各企業のIRページをご確認ください。
          </p>
        </section>

        {/* ── 5. カテゴリから探す ── */}
        <section aria-labelledby="category-heading">
          <h2 id="category-heading" className="text-base font-bold text-foreground mb-3">
            出費カテゴリから探す
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(EXPENSE_CATEGORY_SLUGS).map(([cat, slug]) => (
              <Link prefetch={false}
                key={slug}
                href={`/expense/${slug}`}
                className="inline-flex items-center px-2.5 py-1 rounded-md border border-border bg-card text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
              >
                {cat}
              </Link>
            ))}
          </div>
          <div className="mt-4 text-center">
            <Link href="/stocks" className={buttonVariants({ variant: "outline", size: "sm" })}>
              優待実施中{DATA_STATS.active}銘柄の一覧を見る →
            </Link>
          </div>
        </section>

        {/* ── 6. サイトの特徴 ── */}
        <section aria-labelledby="features-heading">
          <h2 id="features-heading" className="text-base font-bold text-foreground mb-4">
            サイトの特徴
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FEATURES.map(({ title, body }) => (
              <div key={title} className="border border-border rounded-xl p-4 bg-card">
                <p className="font-semibold text-sm text-foreground mb-1.5">{title}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── 6.4 ガイド記事(読み物)への導線 ── */}
        <section aria-labelledby="guide-articles-heading">
          <h2 id="guide-articles-heading" className="text-base font-bold text-foreground mb-2">
            株主優待のガイド
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed mb-4">
            受け取るまでの流れ・権利付最終日と継続保有条件・権利確定月の分散・情報の確かめ方・変更や廃止の実例を、掲載データをもとに解説しています。
          </p>
          <ul className="space-y-2">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link prefetch={false}
                  href={`/guide/${g.slug}`}
                  className="block border border-border rounded-xl p-4 bg-card hover:bg-muted/50 transition-colors"
                >
                  <p className="font-semibold text-sm text-primary underline mb-1">{g.title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{g.description}</p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs">
            <Link href="/guide" className="text-primary underline">ガイドの一覧へ</Link>
          </p>
        </section>

        {/* ── 6.5 データの作り方(解説コンテンツへの導線) ── */}
        <section aria-labelledby="guide-heading">
          <h2 id="guide-heading" className="text-base font-bold text-foreground mb-2">
            掲載データの作り方
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed mb-4">
            年間優待価値・利回り・初回受取見込みなどの数字は、決まったルールで掲載データから計算しています。
            計算方法と、優待の変更・廃止の記録はそれぞれのページで公開しています。
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {GUIDE_LINKS.map(({ href, title, body }) => (
              <li key={href}>
                <Link prefetch={false}
                  href={href}
                  className="block h-full border border-border rounded-xl p-4 bg-card hover:bg-muted/50 transition-colors"
                >
                  <p className="font-semibold text-sm text-primary underline mb-1.5">{title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ── 7. よくある質問 ── */}
        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-base font-bold text-foreground mb-4">
            よくある質問
          </h2>
          <div className="space-y-2">
            {FAQ_ITEMS.map(({ q, a }) => (
              <details
                key={q}
                className="border border-border rounded-xl bg-card overflow-hidden"
              >
                <summary className="px-4 py-3 text-sm font-medium text-foreground cursor-pointer select-none flex items-start gap-2 list-none [&::-webkit-details-marker]:hidden">
                  <span className="shrink-0 text-primary font-bold mt-px">Q.</span>
                  <span>{q}</span>
                </summary>
                <div className="px-4 pb-4 pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground leading-relaxed">{a}</p>
                </div>
              </details>
            ))}
          </div>
        </section>

        <AdUnit format="horizontal" className="py-2" />

        {/* ── 8. 注意事項・免責 ── */}
        <section aria-labelledby="disclaimer-heading">
          <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-5 space-y-3">
            <h2 id="disclaimer-heading" className="font-bold text-sm text-foreground">
              重要な注意事項
            </h2>
            <ul className="space-y-2 text-xs text-muted-foreground leading-relaxed list-disc list-inside">
              <li>
                本サービスは<strong className="text-foreground">情報提供のみ</strong>を目的としており、
                投資助言・投資勧誘にはあたりません。
              </li>
              <li>
                個別銘柄の売買推奨・目標株価の提示・将来の投資成果の保証は行いません。
              </li>
              <li>
                <strong className="text-foreground">投資判断はご自身の責任</strong>で行ってください。
                本サービスの情報を利用した投資に伴う損益について、運営者は一切の責任を負いません。
              </li>
              <li>
                優待情報は変更・廃止される場合があります。最新情報は各企業のIR情報をご確認ください。
              </li>
              <li>
                完成例カレンダー・権利確定月ごとの代表例は、掲載データから決まった手順で選んだ一例で、特定の銘柄を勧めるものではありません。
                年間優待価値の合計には、公式資料に金額の記載がない優待を当サイトのルールで換算した試算を含む場合があります(
                <Link href="/method#annual-value" className="underline">算出方法</Link>)。
              </li>
              <li>
                権利付最終日は基準日の2営業日前(土日と年末年始を除き、それ以外の祝日は考慮しない)として計算した日付で、必要投資額は株価基準日時点の株価 × 最低株数の目安です。
              </li>
              <li>
                本サービスはすべてのユーザーデータをブラウザ内に保存します。
                サーバーへの個人情報送信は行いません。
              </li>
            </ul>
          </div>
        </section>

      </div>
    </div>
  );
}
