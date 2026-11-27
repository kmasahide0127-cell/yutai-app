"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listUpcomingRightsDeadlines, type RightsDeadlineSource } from "@/lib/rights-deadlines";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
function dateText(d: Date): string {
  return `${d.getMonth() + 1}月${d.getDate()}日(${WEEKDAYS[d.getDay()]})`;
}

/** "YYYY-MM-DD" をローカル時刻の日付にする(サーバーとブラウザでタイムゾーンが違っても同じ日付になるように) */
function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** 1か月あたりに並べる銘柄数。これを超える分は銘柄一覧(月で絞り込み)へ誘導する */
const MAX_PER_MONTH = 12;

/**
 * トップの「今月の権利付最終日が近い銘柄」。
 *
 * ページはビルド時に静的生成されるため、HTML にはビルド日で計算した一覧を入れておき、
 * 表示後にブラウザで閲覧日を起点に計算し直す(銘柄ページの StockDateSections と同じ方式)。
 * 初回描画はサーバーと同じ値にして、ハイドレーションの不一致を避ける。
 *
 * 「あと何日」のような急かす表示はしない(CLAUDE.md「行動経済学レイヤー」: FOMO への対抗)。
 */
export function RightsDeadlines({
  sources,
  buildDate,
}: {
  sources: RightsDeadlineSource[];
  /** ビルド日("YYYY-MM-DD")。静的 HTML とハイドレーション時の一覧はこの日付で作る */
  buildDate: string;
}) {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    setToday(new Date());
  }, []);
  const base = today ?? parseYmd(buildDate);
  const baseDay = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  const groups = listUpcomingRightsDeadlines(base, sources);

  return (
    <section aria-labelledby="rights-deadlines-heading" className="space-y-3">
      <div className="space-y-1">
        <h2 id="rights-deadlines-heading" className="text-base font-bold text-foreground">
          今月の権利付最終日が近い銘柄
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          今月・来月が基準日の掲載銘柄を、権利付最終日の近い順に並べた日程の確認用の一覧です。
          この日までに買って保有していると、その月の基準日の株主名簿に載ります。
        </p>
      </div>

      {groups.map(({ year, month, lastTradingDay, items }, index) => (
        <div key={`${year}-${month}`} className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h3 className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm font-bold">
            <span>
              {index === 0 ? "今月" : "来月"}({month}月末が基準日)
            </span>
            <span className="text-xs font-normal text-muted-foreground">
              権利付最終日 {dateText(lastTradingDay)}頃
            </span>
          </h3>
          {items.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {/* 今月分が空になるのは、権利付最終日を過ぎた場合か、基準日の銘柄がない場合 */}
              {lastTradingDay < baseDay
                ? `${month}月分の権利付最終日は過ぎています。`
                : `${month}月が基準日の掲載銘柄はありません。`}
            </p>
          ) : (
            <>
              <ul className="flex flex-wrap gap-1.5">
                {items.slice(0, MAX_PER_MONTH).map((s) => (
                  <li key={s.code}>
                    <Link
                      prefetch={false}
                      href={`/stocks/${s.code}`}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-muted/50"
                    >
                      <span className="font-medium">{s.name}</span>
                      {s.hasHoldingRequirement && (
                        <span className="rounded bg-muted px-1 text-[10px] text-muted-foreground">継続保有条件あり</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="text-xs">
                <Link prefetch={false} href={`/stocks?month=${month}`} className="text-primary underline">
                  {month}月が基準日の{items.length}銘柄をすべて見る →
                </Link>
              </p>
            </>
          )}
        </div>
      ))}

      <p className="text-xs leading-relaxed text-muted-foreground">
        「継続保有条件あり」の銘柄は、今回の基準日に保有しているだけでは優待の対象にならない場合があります。条件は各銘柄ページでご確認ください。
      </p>
    </section>
  );
}
