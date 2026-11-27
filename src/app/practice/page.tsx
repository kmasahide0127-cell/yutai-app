import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { PageNotes } from "@/components/common/PageNotes";
import { buildPageMetadata } from "@/lib/seo";
import {
  PRACTICE,
  PRACTICE_PUBLISHED,
  hasUnfilled,
  listedAnnualValueTotal,
  resolvePracticeHoldings,
} from "@/lib/practice";
import { formatPriceBasisDate } from "@/lib/yutai-data";

// 本人の事実が入るまでは下書き。noindex・ナビ未リンク・sitemap 非掲載にする(src/lib/practice.ts の PRACTICE_PUBLISHED)
const isDraft = !PRACTICE_PUBLISHED || hasUnfilled(PRACTICE);

export const metadata = buildPageMetadata({
  title: "運営者の実践 — わが家の優待カレンダーの組み方",
  description:
    "優待マッチの運営者が、自分の家計で株主優待のカレンダーをどう組んでいるかを、保有の考え方・実際の組み方・1年間の結果の順に紹介します。銘柄を勧めるものではなく、一つの家計の実例です。",
  path: "/practice",
  noindex: isDraft,
});

function yen(v: number): string {
  return `${v.toLocaleString("ja-JP")}円`;
}

/** 運営者が記入する箇所。未記入のときは目立つ形で残し、推測の文章では埋めない */
function Placeholder({ what }: { what: string }) {
  return (
    <span className="rounded bg-amber-100 px-1 font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
      【要記入: {what}】
    </span>
  );
}

/** 記入済みの文章は空行で段落に分け、未記入ならプレースホルダを出す */
function Filled({ text, what }: { text: string | null; what: string }) {
  if (text === null || text.trim() === "") {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        <Placeholder what={what} />
      </p>
    );
  }
  return (
    <>
      {text.split(/\n{2,}/).map((para) => (
        <p key={para} className="text-sm leading-relaxed text-muted-foreground">
          {para}
        </p>
      ))}
    </>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3" aria-labelledby={id}>
      <h2 id={id} className="text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function PracticePage() {
  const { rows, unknown } = resolvePracticeHoldings(PRACTICE.holdings);
  const listed = listedAnnualValueTotal(rows);
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    stocks: rows.filter((r) => r.yutai.rightsMonths.includes(i + 1)),
  }));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <article className="mx-auto max-w-2xl min-w-0 space-y-8 px-4 py-8">
        <nav className="text-xs text-muted-foreground">
          <Link href="/" className="hover:underline">トップ</Link>
          <span className="mx-2">›</span>
          <span>運営者の実践</span>
        </nav>

        {isDraft && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            下書きです。「【要記入: …】」の箇所は運営者本人の事実を記入する場所で、記入が終わるまで検索エンジンに登録せず、サイト内からもリンクしていません
            (記入先: <code>src/lib/practice.ts</code>)。
          </p>
        )}

        <header className="space-y-2">
          <h1 className="text-2xl font-bold leading-snug">運営者の実践 — わが家の優待カレンダーの組み方</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            優待マッチの運営者が、自分の家計で株主優待をどう組み込んでいるかの記録です。同じ組み方を勧めるものではなく、家族構成や予算、使うお店が違えば合う組み方も変わります。
            一つの家計の実例として読んでください。
          </p>
          <p className="text-xs text-muted-foreground">
            記事の更新日: {PRACTICE.updated ?? <Placeholder what="更新日" />}
          </p>
        </header>

        <Section id="background" title="前提: わが家の状況">
          <Filled text={PRACTICE.background} what="家族構成、優待を始めた時期、優待に充てている予算の規模など" />
        </Section>

        <Section id="approach" title="保有の考え方">
          <Filled text={PRACTICE.approach} what="銘柄を選ぶときに重視していること・避けていること、優待以外(株価・業績)をどう見ているか" />
        </Section>

        <Section id="arrangement" title="実際の組み方">
          <Filled text={PRACTICE.arrangement} what="権利確定月の並べ方、予算の配分、家族の名義やNISAの使い方など" />

          {rows.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              <Placeholder what="保有銘柄(銘柄コード・株数・使い道)。記入すると、下に表と12ヶ月のカレンダーが掲載データから自動で表示されます" />
            </p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[480px] text-left text-xs">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">銘柄</th>
                      <th scope="col" className="px-3 py-2 font-medium">保有株数</th>
                      <th scope="col" className="px-3 py-2 font-medium">権利確定月</th>
                      <th scope="col" className="px-3 py-2 font-medium">家計での使い道</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.code} className="border-t border-border align-top">
                        <td className="px-3 py-2">
                          <Link prefetch={false} href={`/stocks/${r.code}`} className="text-primary underline">
                            {r.yutai.name}({r.code})
                          </Link>
                        </td>
                        <td className="px-3 py-2 tabular-nums">{r.shares.toLocaleString("ja-JP")}株</td>
                        <td className="px-3 py-2">{r.yutai.rightsMonths.map((m) => `${m}月`).join("・")}</td>
                        <td className="px-3 py-2">{r.usage ?? <Placeholder what="使い道" />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ol className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" aria-label="権利確定月のカレンダー">
                {months.map((m) => (
                  <li
                    key={m.month}
                    className={`rounded-lg border p-2 text-xs ${m.stocks.length > 0 ? "border-primary/40 bg-primary/5" : "border-border text-muted-foreground"}`}
                  >
                    <p className="font-semibold">{m.month}月</p>
                    <p className="mt-0.5 leading-snug">{m.stocks.length > 0 ? m.stocks.map((s) => s.yutai.name).join("・") : "なし"}</p>
                  </li>
                ))}
              </ol>
            </>
          )}
          {unknown.length > 0 && (
            <p className="text-xs text-destructive">
              掲載データにない銘柄コードがあるため表示していません: {unknown.join("、")}
            </p>
          )}
        </Section>

        <Section id="savings" title="1年間でどれくらい出費が減ったか">
          <Filled text={PRACTICE.savings} what="家計簿などで確かめた、優待で減った出費の実績(金額と、どの出費が減ったか)" />
          {rows.length > 0 && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              参考: 上の保有銘柄の、掲載データ上の年間優待価値の合計(最低株数での値)は{yen(listed.total)}です
              {listed.includesEstimate && "(当サイトの試算を含みます)"}。実際に使った金額とは異なります。
            </p>
          )}
        </Section>

        <Section id="lessons" title="うまくいかなかったこと・やめたこと">
          <Filled text={PRACTICE.lessons} what="使い切れなかった優待、手放した銘柄とその理由、続けるうえでの手間など" />
        </Section>

        <section className="space-y-2 text-sm">
          <h2 className="text-base font-bold">自分の条件で組む場合</h2>
          <p className="leading-relaxed text-muted-foreground">
            自分の生活の出費から候補を探すには<Link href="/onboarding" className="text-primary underline">生活から診断</Link>、
            権利確定月の分散の考え方は<Link href="/guide/calendar" className="text-primary underline">年間優待カレンダーの組み立て方</Link>を参照してください。
          </p>
        </section>

        <PageNotes
          items={[
            <>このページは運営者個人の家計での実例紹介で、掲載している銘柄の購入や組み方を勧めるものではありません。</>,
            <>
              銘柄名・権利確定月・年間優待価値は掲載データ(株価基準日 {rows[0] ? formatPriceBasisDate(rows[0].yutai) : "—"} 時点)の値で、
              優待内容は変更・廃止される場合があります。最新の内容は各企業のIRページで確認してください。
            </>,
            <>
              本ページは情報提供を目的としており、投資助言・投資勧誘ではありません。投資判断はご自身の責任でお願いします(
              <Link href="/terms" className="underline">利用規約</Link>)。
            </>,
          ]}
        />
      </article>
    </div>
  );
}
