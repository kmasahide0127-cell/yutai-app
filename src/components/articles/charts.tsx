// 分析記事用の図表部品。外部ライブラリは使わず、Tailwind の幅指定で棒グラフを描く。
// 数値は必ず文字でも表示する(色や長さだけに頼らない)。

import Link from "next/link";
import type { Yutai } from "@/lib/yutai-data";
import { formatPriceBasisDate } from "@/lib/yutai-helpers";

export function fmtYen(n: number | null): string {
  return n === null ? "—" : `${Math.round(n).toLocaleString("ja-JP")}円`;
}
export function fmtPct(n: number | null, digits = 1): string {
  return n === null ? "—" : `${n.toFixed(digits)}%`;
}
export function fmtMan(n: number | null): string {
  return n === null ? "—" : `${(n / 10_000).toLocaleString("ja-JP", { maximumFractionDigits: 1 })}万円`;
}

export type BarRow = { label: string; value: number; text: string; sub?: string };

/** 横棒グラフ。value の最大値を 100% 幅にそろえる */
export function BarChart({ title, rows, caption }: { title: string; rows: BarRow[]; caption?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 0) || 1;
  return (
    <figure className="space-y-2 rounded-xl border border-border bg-card p-4">
      <figcaption className="text-sm font-bold text-foreground">{title}</figcaption>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[7.5rem_1fr] items-center gap-2 text-xs sm:grid-cols-[9rem_1fr]">
            <span className="text-muted-foreground">{r.label}</span>
            <span className="flex items-center gap-2">
              <span
                className="block h-4 rounded-sm bg-primary/70"
                style={{ width: `${Math.max((r.value / max) * 100, r.value > 0 ? 1.5 : 0)}%` }}
                aria-hidden="true"
              />
              <span className="shrink-0 tabular-nums text-foreground">
                {r.text}
                {r.sub && <span className="ml-1 text-muted-foreground">{r.sub}</span>}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {caption && <p className="text-[11px] leading-relaxed text-muted-foreground">{caption}</p>}
    </figure>
  );
}

/** 横スクロールできる表 */
export function DataTable({ head, rows, caption }: { head: string[]; rows: (string | number)[][]; caption?: string }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[28rem] text-xs">
        {caption && <caption className="p-2 text-left text-[11px] text-muted-foreground">{caption}</caption>}
        <thead className="bg-muted/50 text-left">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-semibold text-foreground">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-border">
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="px-3 py-2 text-left font-normal text-foreground">{c}</th>
                ) : (
                  <td key={j} className="px-3 py-2 tabular-nums text-muted-foreground">{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 計算方法のブロック。式と対象を明記する */
export function MethodBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-1 rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
      <p className="font-semibold text-foreground">計算方法</p>
      {children}
    </div>
  );
}

/** 集計に使ったデータの出典。実例の銘柄から銘柄ページと企業の公式ページへリンクする */
export function SourceBox({ examples, extra }: { examples: Yutai[]; extra?: React.ReactNode }) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-xs leading-relaxed text-muted-foreground">
      <p className="font-semibold text-foreground">出典</p>
      <p>
        集計の元は、当サイトの銘柄データ(優待内容・必要株数・権利確定月・継続保有条件は企業のIRページ・公式優待ページ・適時開示、
        または証券会社の優待ページで照合、必要投資額は表示した日付の終値から計算。最新とは限りません)です。
        照合の手順は<Link href="/about" className="text-primary underline">このサイトについて</Link>、
        年間価値・利回りの定義は<Link href="/method" className="text-primary underline">算出方法</Link>、
        反映した変更の記録は<Link href="/changelog" className="text-primary underline">更新履歴</Link>にあります。
      </p>
      {extra}
      {examples.length > 0 && (
        <div className="space-y-1">
          <p>集計に含まれる銘柄の例(証券コード順の先頭から。推奨ではなく、データの見え方を示す例です):</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-[11px]">
              <thead className="text-left text-foreground">
                <tr>
                  <th scope="col" className="py-1 pr-2 font-semibold">銘柄</th>
                  <th scope="col" className="py-1 pr-2 font-semibold">必要株数</th>
                  <th scope="col" className="py-1 pr-2 font-semibold">必要投資額</th>
                  <th scope="col" className="py-1 pr-2 font-semibold">年間価値</th>
                  <th scope="col" className="py-1 pr-2 font-semibold">利回り</th>
                  <th scope="col" className="py-1 pr-2 font-semibold">権利月</th>
                  <th scope="col" className="py-1 font-semibold">照合元</th>
                </tr>
              </thead>
              <tbody>
                {examples.map((y) => (
                  <tr key={y.code} className="border-t border-border">
                    <th scope="row" className="py-1 pr-2 text-left font-normal">
                      <Link prefetch={false} href={`/stocks/${y.code}`} className="text-primary underline">{y.name}({y.code})</Link>
                    </th>
                    <td className="py-1 pr-2 tabular-nums">{y.minShares.toLocaleString("ja-JP")}株</td>
                    <td className="py-1 pr-2 tabular-nums">{fmtYen(y.approxInvestment)}<span className="block text-[11px] text-muted-foreground">{formatPriceBasisDate(y)}</span></td>
                    <td className="py-1 pr-2 tabular-nums">{y.annualValue > 0 ? `${fmtYen(y.annualValue)}${y.annualValueIsEstimate ? "(試算)" : ""}` : "—"}</td>
                    <td className="py-1 pr-2 tabular-nums">{y.annualValue > 0 ? fmtPct(y.yieldPercent, 2) : "—"}</td>
                    <td className="py-1 pr-2">{y.rightsMonths.map((m) => `${m}月`).join("・")}</td>
                    <td className="py-1">
                      {y.sourceUrl ? (
                        <a href={y.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                          {y.sourceType === "ir" ? "企業の公式ページ" : "照合に使ったページ"}
                        </a>
                      ) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/** 条件に合う銘柄から、証券コード順に先頭 n 件(照合元URLがあるものを優先)を例として選ぶ */
export function pickExamples(list: Yutai[], n = 6): Yutai[] {
  const sorted = [...list].sort((a, b) => a.code.localeCompare(b.code));
  const withUrl = sorted.filter((y) => y.sourceUrl);
  return (withUrl.length >= n ? withUrl : sorted).slice(0, n);
}

/** 本文中の内部リンク */
export function A({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link prefetch={false} href={href} className="text-primary underline">{children}</Link>;
}

/** 記事末尾の「よくある疑問」。折りたたまず本文として表示する */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="space-y-3" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-lg font-bold">この数字を読むときのよくある疑問</h2>
      <dl className="space-y-3">
        {items.map(({ q, a }) => (
          <div key={q} className="space-y-1">
            <dt className="text-sm font-semibold text-foreground">{q}</dt>
            <dd className="text-sm leading-relaxed text-muted-foreground">{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
