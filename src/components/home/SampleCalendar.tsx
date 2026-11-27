"use client";

import { useState } from "react";
import Link from "next/link";
import type { SampleCalendarCase } from "@/lib/model-cases";
import { cn } from "@/lib/utils";

function yen(v: number): string {
  return `${v.toLocaleString("ja-JP")}円`;
}

/**
 * トップの「完成例カレンダー」。予算・世帯ごとの一例を切り替えて、12ヶ月の埋まり方と合計を見せる。
 *
 * 中身は診断と同じ計算(runModelCase)でビルド時に作った値を受け取るだけで、ここでは計算しない。
 * 特定銘柄の推奨に見えないよう、見出しと本文の両方で「一例」であることを示す(CLAUDE.md「法的境界」)。
 */
export function SampleCalendar({ cases }: { cases: SampleCalendarCase[] }) {
  const [activeId, setActiveId] = useState(cases[0]?.id);
  const active = cases.find((c) => c.id === activeId) ?? cases[0];
  if (!active) return null;

  return (
    <section aria-labelledby="sample-calendar-heading" className="space-y-4">
      <div className="space-y-1">
        <h2 id="sample-calendar-heading" className="text-lg font-bold text-foreground">
          完成例カレンダー<span className="ml-2 text-sm font-normal text-muted-foreground">(一例)</span>
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          予算と世帯の条件を入れたときに、診断と同じ計算で組み立てた年間優待カレンダーの一例です。
          条件が変われば組み合わせも変わります。
        </p>
      </div>

      <div role="tablist" aria-label="条件の例" className="flex flex-wrap gap-1.5">
        {cases.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={c.id === active.id}
            aria-controls="sample-calendar-panel"
            onClick={() => setActiveId(c.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs transition-colors",
              c.id === active.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div id="sample-calendar-panel" role="tabpanel" className="space-y-3 rounded-xl border border-border bg-card p-4">
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-muted/30 py-2">
            <dt className="text-xs text-muted-foreground">年間優待価値の合計</dt>
            <dd className="text-lg font-bold tabular-nums text-foreground">
              {yen(active.totalAnnualValue)}
              <span className="text-xs font-normal">相当</span>
            </dd>
          </div>
          <div className="rounded-lg bg-muted/30 py-2">
            <dt className="text-xs text-muted-foreground">埋まった月</dt>
            <dd className="text-lg font-bold tabular-nums text-foreground">
              {active.coveredMonthCount}
              <span className="text-xs font-normal">/12ヶ月</span>
            </dd>
          </div>
          <div className="rounded-lg bg-muted/30 py-2">
            <dt className="text-xs text-muted-foreground">必要投資額の合計</dt>
            <dd className="text-lg font-bold tabular-nums text-foreground">
              {(active.totalInvestment / 10000).toFixed(1)}
              <span className="text-xs font-normal">万円</span>
            </dd>
          </div>
        </dl>

        <ol className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" aria-label="月ごとの埋まり方">
          {active.months.map(({ month, stocks }) => (
            <li
              key={month}
              className={cn(
                "min-h-16 rounded-lg border p-2 text-xs",
                stocks.length > 0 ? "border-primary/40 bg-primary/5" : "border-dashed border-border text-muted-foreground"
              )}
            >
              <p className="font-bold text-foreground">{month}月</p>
              {stocks.length > 0 ? (
                <ul className="mt-0.5 space-y-0.5">
                  {stocks.map((s) => (
                    <li key={s.code} className="truncate">
                      <Link prefetch={false} href={`/stocks/${s.code}`} className="underline-offset-2 hover:underline">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-0.5">空き</p>
              )}
            </li>
          ))}
        </ol>

        <p className="text-xs leading-relaxed text-muted-foreground">
          今年の予算{yen(active.budget)}・{active.householdSize}人世帯の一例です。空いた月は、来年以降の買い足しで埋めていく想定です。
          {active.includesEstimate && "年間優待価値には、金額の記載がない優待を当サイトのルールで換算した値を含みます。"}
        </p>
      </div>

      <div className="text-center">
        <Link href="/onboarding" className="text-sm font-medium text-primary underline">
          自分の条件でカレンダーを組んでみる →
        </Link>
      </div>
    </section>
  );
}
