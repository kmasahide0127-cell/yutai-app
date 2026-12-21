import { BRAND_PAGE_SLUGS } from "@/lib/landing-slugs";
import { editorialOf } from "@/lib/editorials";
import { formatYieldPercent } from "@/lib/yield-display";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { YUTAI_LIST, formatPriceBasisDate, hasActiveYutai, isAnnualizedYutai, isVerifiedYutai } from "@/lib/yutai-data";
import {
  describeCalendarPosition,
  getMatchingExpenseCategoriesForYutai,
  getRelatedYutai,
  EXPENSE_CATEGORY_SLUGS,
} from "@/lib/matching";
import {
  estimateFirstReceipt,
  formatOneTimeBenefits,
  getAbolishedNotice,
  getHoldingRequirementNotice,
  isAbolished,
} from "@/lib/product-search";
import { AppHeader } from "@/components/AppHeader";
import { FirstReceiptSection, ReceiptFlowSection, StockFaqSection } from "@/components/stock/StockDateSections";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import AffiliateBanner from "@/components/AffiliateBanner";
import { ogImageFor } from "@/lib/seo";
import { MyYutaiButtons } from "@/components/my/MyYutaiButtons";
import { calendarMonths } from "@/lib/landing-data";
import { budgetBandOf } from "@/lib/budget-bands";
import { benefitKindOf } from "@/lib/article-stats";
import { serializeJsonLd } from "@/lib/utils";
import { nextRightsLastTradingDay } from "@/lib/stock-guide";
import { CHANGELOG } from "@/lib/changelog-data";
import { buildStockCommentary } from "@/lib/stock-commentary";
import {
  buildReceiptFlow,
  buildShareTiers,
  buildStockFaq,
  buildUsageForms,
  explainExpenseMatch,
  getCategoryAlternatives,
} from "@/lib/stock-guide";

export async function generateStaticParams() {
  return YUTAI_LIST.filter((y) => hasActiveYutai(y) || isAbolished(y)).map((yutai) => ({
    code: yutai.code,
  }));
}

// 「初回受取見込み」など今日の日付で変わる部分は、ブラウザで閲覧日を起点に計算し直す
// (StockDateSections)。そのためページ自体はビルド時にだけ生成し、定期的な再生成はしない。
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const yutai = YUTAI_LIST.find((y) => y.code === code);
  if (!yutai) return { title: "銘柄が見つかりません" };

  const rightsStr = yutai.rightsMonths.map((m) => `${m}月`).join("・");
  const brandStr = yutai.brands.slice(0, 3).join("・");
  const abolished = isAbolished(yutai);
  const oneTimeText = formatOneTimeBenefits(yutai);
  const valueText = isAnnualizedYutai(yutai)
    ? `年間優待価値${yutai.annualValue.toLocaleString()}円相当${yutai.annualValueIsEstimate ? "(当サイト試算)" : ""}`
    : oneTimeText ?? "";
  const description = abolished
    ? `${yutai.name}(${yutai.code}): ${getAbolishedNotice(yutai)}。` +
      `${brandStr ? brandStr + "など。" : ""}${yutai.description.slice(0, 80)}`
    : `${yutai.name}(${yutai.code})の株主優待。` +
      `${brandStr ? brandStr + "など。" : ""}` +
      `${valueText}、権利確定月: ${rightsStr}。` +
      `${isVerifiedYutai(yutai) ? "検証済み銘柄。" : ""}` +
      `${yutai.description.slice(0, 60)}`;

  return {
    title: abolished
      ? `${yutai.name}(${yutai.code}) 株主優待【廃止済み】`
      : `${yutai.name}(${yutai.code}) 株主優待`,
    description,
    alternates: { canonical: `/stocks/${yutai.code}` },
    // index 対象は手書き解説(editorial)がある実施中の銘柄だけ。解説のない銘柄は掲載データからの自動文だけで
    // 銘柄ごとの違いが数字に限られるため noindex,follow にする(ページは残し、利用者には今まで通り見える。sitemap からも外す)。
    // 廃止銘柄も「廃止された事実」だけの短い内容のため noindex
    ...(abolished || !editorialOf(yutai.code) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `${yutai.name}(${yutai.code}) - 株主優待情報 | 優待マッチ`,
      description,
      url: `${siteConfig.url}/stocks/${yutai.code}`,
      type: "article",
      images: [{ ...ogImageFor(`/stocks/${yutai.code}`), alt: `${yutai.name} 株主優待` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${yutai.name}(${yutai.code}) 株主優待`,
      description,
      images: [ogImageFor(`/stocks/${yutai.code}`).url],
    },
  };
}

function formatYen(amount: number): string {
  return `${amount.toLocaleString()}円`;
}
function formatMonths(months: number[]): string {
  if (!months || months.length === 0) return "未定";
  return months.map((m) => `${m}月`).join("・");
}

export default async function StockDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const yutai = YUTAI_LIST.find((y) => y.code === code);
  if (!yutai) notFound();
  // 廃止銘柄は「2023年2月権利分をもって廃止」という事実を返す必要があるため、
  // 優待価値0でも 404 にしない。単に優待を実施していない銘柄のみ 404 とする。
  const abolished = isAbolished(yutai);
  const delisted = abolished && yutai.abolishedKind === "delisted";
  if (!hasActiveYutai(yutai) && !abolished) notFound();
  // /brands にセクションがあるブランド(10銘柄未満のブランドは /brands の1ページにまとめている)
  const brandSections = BRAND_PAGE_SLUGS.filter((b) => yutai.brands.includes(b.brand));
  const annualized = isAnnualizedYutai(yutai);
  const oneTimeText = formatOneTimeBenefits(yutai);
  const holdingNotice = getHoldingRequirementNotice(yutai);
  // PR は確認元(企業IR または 証券会社の優待ページ)で照合済みの実施中銘柄に出す。
  // どこでも照合できていない銘柄(sourceType 未設定)と廃止銘柄のページでは口座開設を促さない。
  const showPr = !abolished && yutai.sourceType !== undefined;

  const abolishedNotice = getAbolishedNotice(yutai);
  const firstReceipt = estimateFirstReceipt(yutai);
  const nextCum = nextRightsLastTradingDay(yutai);
  // カレンダーの着地ページがあるのは今月を含む6か月だけ。権利付最終日の月が範囲外ならリンクしない
  const nextCumSlug = nextCum ? `${nextCum.cum.getFullYear()}-${String(nextCum.cum.getMonth() + 1).padStart(2, "0")}` : null;
  const calendarSlug = nextCumSlug && calendarMonths().some((m) => `${m.year}-${String(m.month).padStart(2, "0")}` === nextCumSlug) ? nextCumSlug : null;
  const stockChangelog = CHANGELOG.filter((c) => c.code === yutai.code).sort((a, b) => b.date.localeCompare(a.date));
  const reportHref = `mailto:yutaiinfoshare@gmail.com?subject=${encodeURIComponent(`【誤りの報告】${yutai.name}(${yutai.code})`)}&body=${encodeURIComponent(`銘柄コード: ${yutai.code}\n銘柄名: ${yutai.name}\n誤りと思われる箇所:\n根拠(公式ページのURLなど):\n`)}`;
  const matchingExpenseCategories = getMatchingExpenseCategoriesForYutai(yutai);
  const relatedYutai = getRelatedYutai(yutai, YUTAI_LIST);
  const calendarPosition = abolished ? null : describeCalendarPosition(yutai, YUTAI_LIST);
  const commentary = buildStockCommentary(yutai, YUTAI_LIST);
  // 手書き解説。ある銘柄では解説を主役にし、自動文は先頭の1段落だけの補足にする
  const editorial = abolished ? undefined : editorialOf(yutai.code);
  const commentaryParagraphs = editorial ? commentary.paragraphs.slice(0, 1) : commentary.paragraphs;
  const shareTiers = buildShareTiers(yutai);
  const receiptFlow = buildReceiptFlow(yutai);
  const usageForms = buildUsageForms(yutai);
  const alternatives = getCategoryAlternatives(yutai, YUTAI_LIST);
  const faq = buildStockFaq(yutai, YUTAI_LIST);
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${yutai.name}(${yutai.code}) の株主優待情報`,
    description: yutai.description,
    author: {
      "@type": "Organization",
      name: "優待マッチ",
      url: siteConfig.url,
    },
    publisher: {
      "@type": "Organization",
      name: "優待マッチ",
      url: siteConfig.url,
    },
    datePublished: yutai.lastVerified,
    // 手書き解説を書いた・直した銘柄は解説の日付(内容を変えたページだけ更新する)
    dateModified: [yutai.lastVerified, editorialOf(yutai.code)?.updated ?? ""].sort().at(-1),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteConfig.url}/stocks/${yutai.code}`,
    },
    inLanguage: "ja-JP",
    about: {
      "@type": "Corporation",
      name: yutai.name,
      tickerSymbol: yutai.code,
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      {faq.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }} />
      )}
      <div className="mx-auto max-w-2xl min-w-0 space-y-6 px-4 py-8">

        {/* パンくず */}

        {/* 銘柄ヘッダー */}
        <header className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{yutai.name}</h1>
            <span className="text-sm text-muted-foreground tabular-nums">({yutai.code})</span>
            {abolished && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs font-medium">
                {delisted ? "上場廃止" : "優待廃止"}
              </span>
            )}
            {isVerifiedYutai(yutai) ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs font-medium">
                ✓ 検証済み
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-xs font-medium">
                ⚠ 参考情報
              </span>
            )}
            <span className="text-xs text-muted-foreground">{verificationLabel(yutai)}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {abolished
              ? delisted
                ? "上場廃止となった銘柄です。過去の優待内容を記録として掲載しています。"
                : "株主優待制度は廃止されています。過去の制度内容を記録として掲載しています。"
              : "株主優待の詳細情報と該当する出費カテゴリ"}
          </p>
        </header>

        {/* 廃止済み銘柄: 非表示にせず「いつの権利分で終わったか」を明示する */}
        {abolished && (
          <section
            className="rounded-xl border border-dashed border-border bg-muted/40 p-4 space-y-1"
            aria-label="株主優待の廃止について"
          >
            <p className="text-sm font-bold">{abolishedNotice}</p>
            {yutai.abolishedNote && (
              <p className="text-sm text-muted-foreground">{yutai.abolishedNote}</p>
            )}
            {!delisted && (
              <p className="text-xs text-muted-foreground pt-1">
                現在この銘柄で優待を受け取ることはできません。制度が再開される場合もあるため、
                最新情報は企業のIRページでご確認ください。
              </p>
            )}
          </section>
        )}

        {/* 数値サマリー(廃止銘柄では「年間0円」の表示が誤解を招くため出さない) */}
        {!abolished && (
          <section className="rounded-xl border-2 border-primary bg-primary/5 p-5" aria-label="優待概要">
            {annualized ? (
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">年間優待価値</p>
                  <p className="text-lg font-bold tabular-nums">{formatYen(yutai.annualValue)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">必要投資額（目安）</p>
                  <p className="text-lg font-bold tabular-nums">{formatYen(yutai.approxInvestment)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">優待利回り</p>
                  <p className="text-lg font-bold tabular-nums">{formatYieldPercent(yutai)}</p>
                </div>
                {/* 公式に金額の記載がない優待は、年間価値・利回りが当サイトの試算であることを明示する */}
                {yutai.annualValueIsEstimate && (
                  <p className="col-span-3 text-xs text-muted-foreground">
                    年間価値は当サイトの換算ルールによる試算です（公式資料に金額の記載がない優待のため。
                    <Link href="/method#annual-value" className="text-primary underline">
                      算出方法
                    </Link>
                    ）
                  </p>
                )}
              </div>
            ) : (
              // 単発優待: 毎年もらえないため年換算・利回りを出さない
              <div className="grid grid-cols-2 gap-3 text-center">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">優待(単発・毎年ではありません)</p>
                  <p className="text-sm font-bold">{oneTimeText}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">必要投資額（目安）</p>
                  <p className="text-lg font-bold tabular-nums">{formatYen(yutai.approxInvestment)}</p>
                </div>
                <p className="col-span-2 text-xs text-muted-foreground">
                  継続保有の到達時に1回ずつ受け取る優待のため、年間優待価値・優待利回りは算出していません。
                </p>
              </div>
            )}
            <div className="mt-3 pt-3 border-t border-primary/20 text-xs text-muted-foreground text-center space-y-0.5">
              <p>
                最低 {yutai.minShares}株 / 権利確定月: {formatMonths(yutai.rightsMonths)}
                {yutai.holdingRequirement ? ` / ${yutai.holdingRequirement}の継続保有が条件` : ""}
              </p>
              {/* 必要投資額・利回りの株価基準日。記録がない場合は日付を作らず「未記録」と出す */}
              <p>
                初回受取見込み: {firstReceipt ? firstReceipt.label : "算出していません(条件の確認が必要です)"}
                {nextCum && ` / 次回の権利付最終日(掲載時点): ${nextCum.cumText}(基準日 ${nextCum.recordLabel})`}
              </p>
              <p>
                株価基準日: {formatPriceBasisDate(yutai)}(必要投資額 = 株価 × {yutai.minShares}株)
                {" "}
                <Link href="/method#yield" className="underline">算出方法</Link>
              </p>
            </div>
          </section>
        )}

        {!abolished && <MyYutaiButtons code={yutai.code} />}

        {/* 取得可能最短日: 今から買った場合に初回の優待を受け取れる見込み時期 */}
        <FirstReceiptSection yutai={yutai} initialEstimate={firstReceipt} holdingNotice={holdingNotice} />

        {/* 優待内容 */}
        <section className="space-y-2" aria-labelledby="yutai-detail-heading">
          <h2 id="yutai-detail-heading" className="text-base font-bold">優待内容</h2>
          <p className="text-sm leading-relaxed">{yutai.description}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-border bg-card p-3 text-xs">
            <dt className="text-muted-foreground">必要株数</dt>
            <dd>{yutai.minShares.toLocaleString()}株以上{abolished ? "(制度があった当時)" : ""}</dd>
            <dt className="text-muted-foreground">権利確定月</dt>
            <dd>{formatMonths(yutai.rightsMonths)}(年{yutai.rightsMonths.length}回)</dd>
            <dt className="text-muted-foreground">継続保有条件</dt>
            <dd>
              {yutai.holdingRequirement
                ? `${yutai.holdingRequirement}${yutai.requiredConsecutiveRecords ? `(${formatMonths(yutai.recordMonths ?? yutai.rightsMonths)}末の名簿に連続${yutai.requiredConsecutiveRecords}回記録)` : "(判定方法は未確認)"}`
                : "なし(掲載データ時点)"}
            </dd>
            <dt className="text-muted-foreground">確認元</dt>
            <dd>{verificationLabel(yutai)}</dd>
          </dl>
        </section>

        {/* 株数ティア一覧: 説明文に書かれた株数ごとの内容と、同じ株価で換算した必要投資額 */}
        {shareTiers.length > 0 && (
          <section className="space-y-2" aria-labelledby="tiers-heading">
            <h2 id="tiers-heading" className="text-base font-bold">
              {abolished ? "保有株数ごとの内容(制度があった当時)" : "保有株数ごとの優待内容と必要投資額"}
            </h2>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">保有株数</th>
                    <th scope="col" className="px-3 py-2 font-medium">優待内容(優待内容の記載より)</th>
                    <th scope="col" className="px-3 py-2 font-medium">年間換算</th>
                    {!abolished && <th scope="col" className="px-3 py-2 font-medium">必要投資額の目安</th>}
                  </tr>
                </thead>
                <tbody>
                  {shareTiers.map((row) => (
                    <tr key={row.shares} className="border-t border-border align-top">
                      <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                        {row.shares.toLocaleString()}株{row.isBase ? "(最低)" : ""}
                      </td>
                      <td className="px-3 py-2 leading-relaxed">{row.content}</td>
                      <td className="px-3 py-2 tabular-nums">{abolished ? "—" : row.annualValueText}</td>
                      {!abolished && <td className="px-3 py-2 tabular-nums whitespace-nowrap">{formatYen(row.investment)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {shareTiers.length > 1
                ? `優待内容の記載に${shareTiers.length}段階の株数が書かれています。年間換算額は当サイトで最低株数の分だけを入力しており、それ以外の株数は換算していません。`
                : `株数による内容の違いは記載されていないため、最低株数の1行のみです${yutai.holdingRequirement ? `(${yutai.holdingRequirement}の継続保有が条件)` : ""}。`}
              {!abolished &&
                ` 必要投資額は株価基準日(${formatPriceBasisDate(yutai)})の株価 × 株数で計算した目安で、売買手数料は含めていません。`}
            </p>
          </section>
        )}

        {/* 受け取るまでの流れ: 次の基準日・権利付最終日・名簿記録の日程を、この銘柄の条件から算出 */}
        <ReceiptFlowSection yutai={yutai} initialSteps={receiptFlow} />

        {/* 使い方: 優待内容の記載から読み取れる受け取り形式と、掲載データ上の利用先 */}
        {!abolished && (
          <section className="space-y-2" aria-labelledby="usage-heading">
            <h2 id="usage-heading" className="text-base font-bold">優待の使い方</h2>
            {usageForms.length > 0 ? (
              <ul className="space-y-2">
                {usageForms.map((u) => (
                  <li key={u.quote} className="text-sm leading-relaxed">
                    <span className="font-semibold">{u.form}</span>
                    <span className="text-muted-foreground">: 「{u.quote}」— {u.note}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                優待内容の記載から受け取り形式を特定できなかったため、内容は上の「優待内容」の記載のとおりです。
              </p>
            )}
            {yutai.brands.length > 0 && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                掲載データで対応付けている利用先・関連サービスは{yutai.brands.slice(0, 6).join("、")}
                {yutai.brands.length > 6 ? `など${yutai.brands.length}件` : ""}です。
                {matchingExpenseCategories.length > 0 &&
                  `家計の出費では「${matchingExpenseCategories.join("」「")}」に充てる使い方に対応付けています。`}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              有効期限・利用できる店舗の範囲・併用の可否などの利用条件は掲載データに含めていません。届いた優待の案内と企業の公式ページで確認してください。
            </p>
          </section>
        )}

        {/* 手書き解説(掲載データの事実だけで、どんな人に向くか・注意点を書いたもの) */}
        {editorial && (
          <section className="space-y-3 rounded-xl border border-border bg-card p-4" aria-labelledby="editorial-heading">
            <h2 id="editorial-heading" className="text-base font-bold">この優待の解説</h2>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">どんな人に向くか</h3>
              <p className="text-sm leading-relaxed">{editorial.fit.join("")}</p>
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">注意点</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {editorial.cautions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-muted-foreground">
              掲載データと<Link href="/changelog" className="underline">更新履歴</Link>の記録をもとに運営者が書いた解説です({editorial.updated})。
              売買を勧めるものではありません。
            </p>
          </section>
        )}

        {/* 銘柄固有の解説(掲載データから文章化。数値・バッジだけのページにしないため)。手書き解説がある銘柄では短い補足 */}
        <section className="space-y-4" aria-labelledby="commentary-heading">
          <h2 id="commentary-heading" className="text-base font-bold">
            {abolished ? "この銘柄の優待の記録" : editorial ? "データから見た補足" : "この銘柄の優待のポイント"}
          </h2>
          {commentaryParagraphs.map((p) => (
            <div key={p.heading} className="space-y-1">
              <h3 className="text-sm font-semibold">{p.heading}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{p.sentences.join("")}</p>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            掲載データ(基準日 {yutai.priceUpdatedAt ?? yutai.lastVerified})から自動で算出した説明です。順位・中央値は当サイト掲載銘柄の中での値で、
            投資判断の材料の一つとしてご利用ください。
          </p>
        </section>

        {/* 権利確定月 */}
        <section className="space-y-2" aria-labelledby="rights-months-heading">
          <h2 id="rights-months-heading" className="text-base font-bold">
            {abolished ? "過去の権利確定月" : "権利確定月"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {yutai.rightsMonths.map((m) => (
              <span
                key={m}
                className="inline-flex items-center px-3 py-1.5 rounded-lg border border-border bg-card text-sm font-medium"
              >
                {m}月末
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {abolished
              ? `制度が実施されていた当時の権利確定月です。現在この基準日で優待を受け取ることはできません（参考情報）。`
              : yutai.holdingRequirement
                ? `権利確定月の最終営業日時点で${yutai.minShares}株以上を保有し、${yutai.holdingRequirement}の継続保有条件を満たしている場合に優待を受け取れます（参考情報）。`
                : `権利確定月の最終営業日時点で${yutai.minShares}株以上保有している場合に優待を受け取れます（参考情報）。`}
          </p>
        </section>

        {/* カレンダー上の位置(掲載データから自動算出) */}
        {calendarPosition && (
          <section className="space-y-1" aria-labelledby="calendar-position-heading">
            <h2 id="calendar-position-heading" className="text-base font-bold">カレンダー上の位置</h2>
            <p className="text-sm leading-relaxed">{calendarPosition}</p>
            <p className="text-xs text-muted-foreground">
              当サイト掲載銘柄のうち、優待を実施中の銘柄を数えた結果です。
            </p>
          </section>
        )}

        {/* 関連ブランド */}
        {yutai.brands && yutai.brands.length > 0 && (
          <section className="space-y-2" aria-labelledby="brands-heading">
            <h2 id="brands-heading" className="text-base font-bold">関連ブランド・サービス</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {yutai.name}の優待に関連するブランド・サービスとして、掲載データでは{yutai.brands.length}件を登録しています。
              名前を選ぶと、<Link href="/search" className="text-primary underline">商品名・ブランド名検索</Link>でその名前に対応する優待銘柄を一覧できます
              (同じブランドを扱う他社の優待が見つかることもあります)。
            </p>
            <div className="flex flex-wrap gap-1.5">
              {yutai.brands.map((brand) => (
                <Link prefetch={false}
                  key={brand}
                  href={`/search?q=${encodeURIComponent(brand)}`}
                  className="inline-flex items-center px-2.5 py-1 rounded-md bg-muted text-xs hover:bg-muted/70"
                >
                  {brand}
                </Link>
              ))}
            </div>
            {brandSections.length > 0 && (
              <p className="text-xs text-muted-foreground">
                ブランド別の一覧:{" "}
                {brandSections.map((b, i) => (
                  <span key={b.slug}>
                    {i > 0 && "・"}
                    <Link prefetch={false} href={`/brands#${b.slug}`} className="text-primary underline">{b.brand}</Link>
                  </span>
                ))}
              </p>
            )}
          </section>
        )}

        {/* 対応出費カテゴリ */}
        {!abolished && matchingExpenseCategories.length > 0 && (
          <section className="space-y-2" aria-labelledby="expense-cats-heading">
            <h2 id="expense-cats-heading" className="text-base font-bold">この優待で削減できる出費</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              当サイトの{matchingExpenseCategories.length}つの出費カテゴリに対応付けています。対応付けの根拠(一致した業種ジャンル・生活タグ)とカテゴリ内の位置は次のとおりです。
            </p>
            <ul className="space-y-1.5">
              {matchingExpenseCategories.map((expense) => {
                const slug = EXPENSE_CATEGORY_SLUGS[expense];
                const pos = commentary.categoryPositions.find((c) => c.expense === expense);
                const reason = explainExpenseMatch(yutai, expense);
                return (
                  <li key={expense} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
                    <Link prefetch={false} href={`/expense/${slug}`} className="font-medium text-primary underline">
                      {expense}
                    </Link>
                    <span className="block text-xs text-muted-foreground mt-0.5">
                      {reason}
                      {pos && pos.stockCount > 1
                        ? ` / 掲載${pos.stockCount}銘柄中、必要投資額は低い方から${pos.investmentRank}番目${pos.valueRank !== null ? `・年間優待価値は高い方から${pos.valueRank}番目` : ""}`
                        : pos
                          ? " / このカテゴリの掲載銘柄はこの銘柄のみ"
                          : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-muted-foreground">
              対応付けのルールは<Link href="/method#expense" className="underline">算出方法</Link>で説明しています。
            </p>
          </section>
        )}

        {/* 同じ出費カテゴリの代替候補: 必要投資額・権利確定月・年間価値の違いを1行で */}
        {alternatives.length > 0 && (
          <section className="space-y-2" aria-labelledby="alternatives-heading">
            <h2 id="alternatives-heading" className="text-base font-bold">
              {abolished ? "同じ出費に使える、実施中の優待" : `「${alternatives[0].expense}」の他の掲載銘柄との違い`}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {abolished
                ? `「${alternatives[0].expense}」カテゴリで、現在優待を実施している掲載銘柄のうち年間優待価値の高い順に${alternatives.length}件です。`
                : `同じ「${alternatives[0].expense}」カテゴリの掲載銘柄から、必要投資額が近い順に${alternatives.length}件を並べています。`}
            </p>
            <ul className="space-y-1.5">
              {alternatives.map((alt) => (
                <li key={alt.yutai.code} className="rounded-lg border border-border bg-card px-3 py-2">
                  <Link prefetch={false} href={`/stocks/${alt.yutai.code}`} className="text-sm font-medium text-primary underline">
                    {alt.yutai.name}({alt.yutai.code})
                  </Link>
                  <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">{alt.line}</p>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              比較のための一覧で、特定の銘柄を勧めるものではありません。カテゴリ全体は
              <Link prefetch={false} href={`/expense/${alternatives[0].slug}`} className="underline">{alternatives[0].expense}に使える株主優待</Link>
              で確認できます。
            </p>
          </section>
        )}

        {/* 銘柄別FAQ(この銘柄のデータで答えられる質問だけ) */}
        <StockFaqSection yutai={yutai} initialFaq={faq} />

        {/* CTA */}
        <section className="rounded-xl border-2 border-primary bg-primary text-primary-foreground p-5 text-center space-y-3">
          <h2 className="text-lg font-bold">
            {abolished ? "ほかの優待を探しますか?" : "あなたにこの優待は合う?"}
          </h2>
          <p className="text-sm opacity-90">
            {abolished
              ? "この優待は廃止されています。生活スタイルから、いま実施中の優待の候補を表示します（無料・1分）"
              : "生活スタイルから、あなたに本当に合う優待を診断します（無料・1分）"}
          </p>
          <Link href="/onboarding" className={buttonVariants({ size: "lg", variant: "secondary" })}>
            無料で診断する
          </Link>
        </section>


        {/* 関連銘柄 */}
        {relatedYutai.length > 0 && (
          <section className="space-y-3" aria-labelledby="related-heading">
            <h2 id="related-heading" className="text-base font-bold">関連する優待銘柄</h2>
            <div className="space-y-2">
              {relatedYutai.map((related) => (
                <Link prefetch={false}
                  key={related.id}
                  href={`/stocks/${related.code}`}
                  className="block rounded-lg border border-border bg-card p-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{related.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        年間 {formatYen(related.annualValue)} / 権利確定: {formatMonths(related.rightsMonths)}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums shrink-0">{related.code}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 解説コンテンツへの導線: 数値の根拠・カテゴリの全体像・データ更新の記録 */}
        <section className="space-y-2" aria-labelledby="guide-links-heading">
          <h2 id="guide-links-heading" className="text-base font-bold">このページの数値と関連する解説</h2>
          <ul className="space-y-1.5 text-sm">
            {commentary.categoryPositions.map((c) => (
              <li key={c.slug}>
                <Link prefetch={false} href={`/expense/${c.slug}`} className="text-primary underline">
                  {c.expense}に使える株主優待({c.stockCount}銘柄)
                </Link>
                <span className="text-xs text-muted-foreground"> — 権利確定月の分布と同カテゴリの全銘柄</span>
              </li>
            ))}
            <li>
              <Link href="/guide" className="text-primary underline">株主優待のガイド</Link>
              <span className="text-xs text-muted-foreground"> — 始め方・権利付最終日・権利月の分散・情報の確かめ方</span>
            </li>
            <li>
              <Link href="/method#annual-value" className="text-primary underline">年間優待価値の算出方法</Link>
              <span className="text-xs text-muted-foreground"> — 割引券・カタログなど金額の記載がない優待の換算ルール</span>
            </li>
            <li>
              <Link href="/method#yield" className="text-primary underline">必要投資額・優待利回りの計算</Link>
              <span className="text-xs text-muted-foreground"> — 株価基準日と計算式</span>
            </li>
            <li>
              <Link href="/method#quality" className="text-primary underline">「検証済み」と「参考情報」の区分</Link>
            </li>
            <li>
              <Link href="/changelog" className="text-primary underline">更新履歴</Link>
              <span className="text-xs text-muted-foreground"> — 優待の変更・廃止とデータ更新の記録</span>
            </li>
          </ul>
        </section>

        {/* この銘柄が載っている切り口別の一覧 */}
        {!abolished && annualized && (
          <section className="space-y-2" aria-labelledby="landing-related-heading">
            <h2 id="landing-related-heading" className="text-base font-bold">同じ切り口の銘柄一覧</h2>
            <ul className="flex flex-wrap gap-1.5 text-xs">
              {yutai.rightsMonths.map((m) => (
                <li key={`m${m}`}><Link href={`/months/${m}`} className="inline-flex min-h-11 items-center rounded-md border border-border px-3 hover:bg-muted/50">{m}月に権利確定する銘柄</Link></li>
              ))}
              {yutai.approxInvestment <= 1_000_000 && (
                <li><Link href={`/budget/${budgetBandOf(yutai.approxInvestment)}`} className="inline-flex min-h-11 items-center rounded-md border border-border px-3 hover:bg-muted/50">必要投資額が同じ帯の銘柄</Link></li>
              )}
              {benefitKindOf(yutai) && (
                <li><Link href={`/types/${benefitKindOf(yutai)!.key}`} className="inline-flex min-h-11 items-center rounded-md border border-border px-3 hover:bg-muted/50">優待の種類が近い銘柄</Link></li>
              )}
              {nextCum && calendarSlug && (
                <li><Link href={`/calendar/${calendarSlug}`} className="inline-flex min-h-11 items-center rounded-md border border-border px-3 hover:bg-muted/50">次の権利付最終日の月のカレンダー</Link></li>
              )}
            </ul>
          </section>
        )}

        {/* この銘柄の変更履歴 */}
        {stockChangelog.length > 0 && (
          <section className="space-y-2" aria-labelledby="stock-changelog-heading">
            <h2 id="stock-changelog-heading" className="text-base font-bold">この銘柄の変更履歴</h2>
            <ul className="space-y-1.5 text-sm">
              {stockChangelog.map((c) => (
                <li key={`${c.date}-${c.kind}`} className="text-muted-foreground">
                  <span className="tabular-nums">{c.date}</span> <span className="font-medium text-foreground">{c.kind}</span> — {c.detail}
                </li>
              ))}
            </ul>
            <p className="text-xs"><Link href="/changelog" className="text-primary underline">すべての更新履歴</Link></p>
          </section>
        )}

        {/* 掲載データ情報 */}
        <section className="pt-4 border-t border-border text-xs text-muted-foreground space-y-1" aria-label="掲載データ情報">
          <p>
            ※ {verificationLabel(yutai)}
            {yutai.sourceUrl && (
              <>
                {" "}(
                <a href={yutai.sourceUrl} className="underline" target="_blank" rel="noopener noreferrer">
                  照合したページ
                </a>
                )
              </>
            )}
            {" / "}
            {isVerifiedYutai(yutai) ? "検証済み銘柄" : "参考情報（企業IRでは未確認）"}
          </p>
          <p>
            ※ 最新の優待内容は
            {/* 企業IRで確認済みの銘柄はそのページへ。それ以外は検索リンクで代替する */}
            <a
              href={
                yutai.sourceUrl
                  ? yutai.sourceUrl
                  : `https://www.google.com/search?q=${encodeURIComponent(yutai.name + " 株主優待 IR")}`
              }
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              {yutai.sourceUrl ? (isVerifiedYutai(yutai) ? "企業IRページ(確認元)" : "確認元ページ") : "企業IRページ等(検索)"}
            </a>
            で必ずご確認ください。
          </p>
          <p>
            <a href={reportHref} className="underline">この情報の誤りを報告する</a>
            (銘柄コードが入ったメールが開きます)
          </p>
          <p>
            ※ 本ページは参考情報であり、投資勧誘ではありません。優待内容は変更・廃止される場合があります。
            投資判断はご自身の責任でお願いします(<Link href="/terms" className="underline">利用規約</Link>)。
          </p>
        </section>

        {/* アフィリエイトバナー(1ページ1本・本文の後。確認元が未記録の銘柄・廃止銘柄には出さない) */}
        {showPr && (
          <section className="space-y-2" aria-label="証券口座のご案内">
            <h2 className="text-base font-bold">この銘柄を購入するには証券口座が必要です</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {yutai.name}の優待の対象は{yutai.minShares.toLocaleString()}株以上の保有で、株価基準日の株価では約{formatYen(yutai.approxInvestment)}が必要です。
              株式の売買には証券口座が必要で、売買手数料は証券会社や取引コースによって異なります。
              口座開設から初回の優待受け取りまでの流れは<Link href="/guide/getting-started" className="text-primary underline">株主優待の始め方</Link>にまとめています。
            </p>
            <AffiliateBanner />
          </section>
        )}

        <Link href="/stocks" className="inline-flex text-sm text-primary hover:underline">
          ← 銘柄一覧に戻る
        </Link>
      </div>
    </div>
  );
}

/**
 * 照合元と確認日の表示文言。
 * "broker" は証券会社の優待ページでの照合であり「検証済み」ではないことを明示する。
 */
function verificationLabel(yutai: (typeof YUTAI_LIST)[number]): string {
  if (yutai.sourceType === "ir") return `企業IR・適時開示で確認（確認日: ${yutai.lastVerified}）`;
  if (yutai.sourceType === "broker") return `証券会社の優待ページで照合（確認日: ${yutai.lastVerified}）`;
  return `優待情報取得日: ${yutai.lastVerified}（確認元の記録なし）`;
}
