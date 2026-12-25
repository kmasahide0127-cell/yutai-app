"use client";

import { formatYieldPercent } from "@/lib/yield-display";
import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ShareSection } from "./ShareSection";
import { HoldingsInput } from "./HoldingsInput";
import AffiliateBanner from "@/components/AffiliateBanner";
import { ResetLink } from "@/components/ResetLink";
import {
  buildBudgetAwareCalendarPackage,
  buildMultiYearCalendarPlan,
  simulateFamilyShare,
  inferPreferenceTags,
  PREFERENCE_TAGS,
  type CategoryGroup,
  type ExpenseCategory,
  type PreferenceTag,
} from "@/lib/matching";
import type { VehicleType } from "@/store/onboarding-store";
import { useDismissedStore } from "@/store/dismissed-store";
import { useMyYutaiStore } from "@/store/my-yutai-store";
import { YUTAI_LIST, DATA_LAST_UPDATED, isVerifiedYutai, type Yutai } from "@/lib/yutai-data";
import { formatPriceBasisDate } from "@/lib/yutai-helpers";

const ALL_PREFERENCE_TAGS_FLAT = Object.values(PREFERENCE_TAGS).flat();

function findTagInfo(tagId: PreferenceTag) {
  return ALL_PREFERENCE_TAGS_FLAT.find((t) => t.id === tagId);
}

function formatYen(amount: number): string {
  return amount.toLocaleString("ja-JP") + "円";
}

function formatRightsMonths(months: number[]): string {
  return months.map((m) => `${m}月`).join("・");
}

function formatJapaneseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

const DATA_LAST_UPDATED_JP = formatJapaneseDate(DATA_LAST_UPDATED);

function formatInvestmentLabel(amount: number): string {
  const man = Math.round(amount / 10000);
  return `${man.toLocaleString()}万円`;
}

function FamilyShareBox({ yutai, householdSize }: { yutai: Yutai; householdSize: number }) {
  const sim = simulateFamilyShare(yutai, householdSize);
  if (sim.type === "individual") {
    return (
      <div className="rounded-lg bg-primary/10 border border-primary/20 p-2.5">
        <p className="text-xs font-medium text-primary">👥 家族分散シミュレーション</p>
        <p className="text-xs text-muted-foreground mt-1">
          {householdSize}名義で取得すると年間{formatYen(sim.totalAnnualValue)}分の優待に
        </p>
        <p className="text-xs text-muted-foreground">
          ※必要投資額: 合計{formatYen(sim.totalInvestment)}
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-lg bg-muted/50 border border-border p-2.5">
      <p className="text-xs font-medium text-foreground">🏠 世帯共有型</p>
      <p className="text-xs text-muted-foreground mt-1">
        1名義で家族{householdSize}人がこの優待を使えます
      </p>
    </div>
  );
}

const CAR_EXPENSE_CATEGORY = "車関連費(ガソリン・駐車場・整備)";

type Props = {
  groupedResults: CategoryGroup[];
  expenseCategoryCount: number;
  budgetCandidates: Yutai[];
  investmentLimit: number;
  householdSize: number;
  vehicleType: VehicleType;
  preferenceTags: PreferenceTag[];
  preferenceTagCounts: Partial<Record<PreferenceTag, number>>;
  shareUrl: string;
  totalStockBudget: number | null;
  planYears: 5 | 10 | null;
};

export function ResultsClient({
  groupedResults,
  expenseCategoryCount,
  budgetCandidates,
  investmentLimit,
  householdSize,
  vehicleType,
  preferenceTags,
  preferenceTagCounts,
  shareUrl,
  totalStockBudget,
  planYears,
}: Props) {
  const perCategoryLimit = useMemo(() => {
    if (expenseCategoryCount <= 1) return 8;
    if (expenseCategoryCount === 2) return 5;
    if (expenseCategoryCount === 3) return 4;
    if (expenseCategoryCount <= 5) return 3;
    return 2;
  }, [expenseCategoryCount]);

  // 「興味なし」と評価された優待は以後の提案から除外し、代わりに次点の候補を繰り上げる
  const dismissedCodes = useDismissedStore((s) => s.dismissedCodes);
  const dismiss = useDismissedStore((s) => s.dismiss);
  const restore = useDismissedStore((s) => s.restore);
  const restoreAll = useDismissedStore((s) => s.restoreAll);
  const dismissedSet = useMemo(() => new Set(dismissedCodes), [dismissedCodes]);

  const visibleGroupedResults = useMemo(
    () =>
      groupedResults.map(({ category, results }) => ({
        category,
        results: results.filter((r) => !dismissedSet.has(r.yutai.code)),
      })),
    [groupedResults, dismissedSet]
  );

  const visibleBudgetCandidates = useMemo(
    () => budgetCandidates.filter((y) => !dismissedSet.has(y.code)),
    [budgetCandidates, dismissedSet]
  );

  const dismissedYutaiList = useMemo(
    () => dismissedCodes.map((code) => YUTAI_LIST.find((y) => y.code === code)).filter((y): y is Yutai => !!y),
    [dismissedCodes]
  );

  const hasAnyResults = visibleGroupedResults.some((g) => g.results.length > 0);

  const { totalSavings, totalInvestment, totalUnique } = useMemo(() => {
    const seen = new Set<string>();
    let savings = 0;
    let investment = 0;
    for (const { results } of visibleGroupedResults) {
      for (const r of results.slice(0, perCategoryLimit)) {
        if (!seen.has(r.yutai.id)) {
          seen.add(r.yutai.id);
          savings += r.annualSavings;
          investment += r.yutai.approxInvestment;
        }
      }
    }
    return { totalSavings: savings, totalInvestment: investment, totalUnique: seen.size };
  }, [visibleGroupedResults, perCategoryLimit]);

  // 予算スライダー。初期値はオンボーディングの investmentLimit
  const [budget, setBudget] = useState(investmentLimit);

  // 保有株
  // 保有株はマイ優待(localStorage)と共有する。診断をやり直しても保有の入力が消えないようにする
  const heldCodes = useMyYutaiStore((s) => s.held);
  const setHeldCodes = useMyYutaiStore((s) => s.setHeld);
  const toggleHeldCode = useMyYutaiStore((s) => s.toggleHeld);
  const heldYutai = useMemo(
    () => heldCodes.map((c) => YUTAI_LIST.find((y) => y.code === c)).filter((y): y is Yutai => !!y),
    [heldCodes]
  );
  const setHeldYutai = (list: Yutai[]) => setHeldCodes(list.map((y) => y.code));

  // サマリーが sticky で画面上部に張り付いたかどうか(張り付いたらコンパクト表示にする)
  const summarySentinelRef = useRef<HTMLDivElement>(null);
  const [isSummaryStuck, setIsSummaryStuck] = useState(false);

  useEffect(() => {
    const el = summarySentinelRef.current;
    if (!el) return;
    // sticky top-[65px](AppHeaderの実高さ)を通過した瞬間にコンパクト化する。値がずれるとコンパクト化が早すぎる/遅すぎるので、下のtop-[65px]と必ず揃える
    const observer = new IntersectionObserver(
      ([entry]) => setIsSummaryStuck(!entry.isIntersecting),
      { rootMargin: "-65px 0px 0px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 月 → 保有済み銘柄のマップ
  const heldCalendarEntries = useMemo(() => {
    const map = new Map<number, Yutai[]>();
    for (const y of heldYutai) {
      for (const m of y.rightsMonths) {
        if (!map.has(m)) map.set(m, []);
        map.get(m)!.push(y);
      }
    }
    return map;
  }, [heldYutai]);

  const toggleHeld = (yutai: Yutai) => toggleHeldCode(yutai.code);

  // 予算・保有株変更のたびにカレンダーを再計算(confirmed累積制約 + ghost候補)
  const cal = useMemo(
    () => buildBudgetAwareCalendarPackage(visibleBudgetCandidates, budget, preferenceTags, heldYutai.map((y) => y.code)),
    [visibleBudgetCandidates, budget, preferenceTags, heldYutai]
  );

  // 長期プラン(任意): 総額・年数が入力されている場合のみ、年ごとの買い足し計画を計算
  const multiYearPlan = useMemo(() => {
    if (totalStockBudget === null || planYears === null) return null;
    return buildMultiYearCalendarPlan(
      visibleBudgetCandidates,
      totalStockBudget,
      planYears,
      preferenceTags,
      heldYutai
    );
  }, [totalStockBudget, planYears, visibleBudgetCandidates, preferenceTags, heldYutai]);

  const calendarYield = cal.confirmedYield.toFixed(1);

  // 保有株の権利月も含めた実際のカバー月数
  const coveredMonthCount = useMemo(() => {
    const months = new Set<number>(cal.confirmed.map((e) => e.month));
    for (const m of heldCalendarEntries.keys()) months.add(m);
    return months.size;
  }, [cal.confirmed, heldCalendarEntries]);

  // 保有株だけがカバーする月数(内訳表示用)
  const heldOnlyMonthCount = useMemo(() => {
    const confirmedMonths = new Set<number>(cal.confirmed.map((e) => e.month));
    let count = 0;
    for (const m of heldCalendarEntries.keys()) {
      if (!confirmedMonths.has(m)) count++;
    }
    return count;
  }, [cal.confirmed, heldCalendarEntries]);

  const shareText = (() => {
    const lines: string[] = [];
    lines.push("🎁 生活から株主優待を逆引きして、私の「年間優待カレンダー」を作ってみました");
    lines.push("");
    if (cal.confirmedYutaiCount > 0) {
      lines.push("📅 私の診断結果");
      lines.push(`・${cal.confirmedYutaiCount}銘柄 / ${coveredMonthCount}ヶ月カバー`);
      lines.push(`・優待利回り: ${calendarYield}%`);
      lines.push("");
    }
    lines.push("食費・外食・交通など毎月の出費を入力するだけで、");
    lines.push("自分の生活にぴったりの優待が見つかります。");
    lines.push("投資の判断はご自身でどうぞ。");
    lines.push("");
    lines.push("👉 同じ診断をしてみる");
    lines.push(shareUrl);
    return lines.join("\n");
  })();

  const shareTextShort = cal.confirmedYutaiCount > 0
    ? `🎁 生活費から株主優待を逆引きする診断を試してみました！\n私の優待カレンダー: ${cal.confirmedYutaiCount}銘柄・${coveredMonthCount}ヶ月カバー\nあなたも診断してみませんか？`
    : "🎁 生活から株主優待を逆引きするツールで診断してみました！";

  return (
    <div className="space-y-8 min-w-0">
      {/* ── 興味なしにした優待の復元(最上部・目につく位置に配置) ── */}
      {dismissedYutaiList.length > 0 && (
        <details className="rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/20 overflow-hidden">
          <summary className="flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-amber-800 dark:text-amber-300 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
            <X className="size-4" />
            興味なしにした優待({dismissedYutaiList.length}件)を確認・戻す
          </summary>
          <div className="px-4 pb-4 space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={restoreAll}
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                すべて提案に戻す
              </button>
            </div>
            <ul className="space-y-1.5">
              {dismissedYutaiList.map((y) => (
                <li key={y.code} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate text-muted-foreground">{y.name}</span>
                  <button
                    type="button"
                    onClick={() => restore(y.code)}
                    className="shrink-0 rounded-md px-2 py-1 text-xs text-primary hover:bg-primary/10 transition-colors"
                  >
                    ↩ 提案に戻す
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}

      {/* ── 年間優待カレンダー + 予算スライダー(統合) ── */}
      {visibleBudgetCandidates.length > 0 && (
        <section className="rounded-xl border-2 border-primary bg-primary/5 p-4">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              📅 年間優待カレンダー
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              今年度の予算内で権利確定月が分散するパッケージを自動構成します
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              一度に12ヶ月を埋める必要はありません。今年埋まらない月は「来年度の追加候補」として表示するので、来年以降も少しずつ買い足しながらカレンダーを完成させていけます。
            </p>
          </div>

          {/* 予算スライダー */}
          <div className="mb-4 rounded-lg bg-background p-3">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">今年度の予算</span>
              <span className="text-lg font-bold tabular-nums">{formatInvestmentLabel(budget)}</span>
            </div>
            <input
              type="range"
              min={100000}
              max={10000000}
              step={100000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>10万円</span>
              <span>1,000万円</span>
            </div>
          </div>

          {/* 保有済み銘柄 */}
          <div className="mb-4 rounded-lg bg-background p-3">
            <HoldingsInput heldYutai={heldYutai} onChange={setHeldYutai} />
          </div>

          {/* パッケージサマリー */}
          {/* サマリーが sticky で張り付いたタイミングを検知するためのセンチネル(見た目には影響しない) */}
          <div ref={summarySentinelRef} />
          {cal.confirmedYutaiCount > 0 ? (
            <>
              <div
                className={cn(
                  "glass-card-sticky sticky top-[65px] z-30 mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4 transition-[padding,box-shadow] duration-200",
                  isSummaryStuck ? "is-stuck gap-1.5 p-2" : "gap-2 p-3"
                )}
              >
                <div className="text-center">
                  <p
                    className={cn(
                      "text-muted-foreground transition-[font-size]",
                      isSummaryStuck ? "text-[10px] leading-tight" : "text-xs"
                    )}
                  >
                    {heldYutai.length > 0 ? "必要投資額(保有分を除く)" : "必要投資額"}
                  </p>
                  <p className={cn("font-bold tabular-nums", isSummaryStuck ? "text-xs" : "text-sm")}>
                    {formatYen(cal.confirmedTotalInvestment)}
                  </p>
                </div>
                <div className="text-center">
                  <p
                    className={cn(
                      "text-muted-foreground transition-[font-size]",
                      isSummaryStuck ? "text-[10px] leading-tight" : "text-xs"
                    )}
                  >
                    年間優待価値
                  </p>
                  <p
                    className={cn(
                      "font-bold text-primary tabular-nums",
                      isSummaryStuck ? "text-xs" : "text-sm"
                    )}
                  >
                    {formatYen(cal.confirmedAnnualValue)}
                  </p>
                </div>
                <div className="text-center">
                  <p
                    className={cn(
                      "text-muted-foreground transition-[font-size]",
                      isSummaryStuck ? "text-[10px] leading-tight" : "text-xs"
                    )}
                  >
                    合計利回り
                  </p>
                  <p className={cn("font-bold tabular-nums", isSummaryStuck ? "text-xs" : "text-sm")}>
                    {calendarYield}%
                  </p>
                </div>
                <div className="text-center">
                  <p
                    className={cn(
                      "text-muted-foreground transition-[font-size]",
                      isSummaryStuck ? "text-[10px] leading-tight" : "text-xs"
                    )}
                  >
                    カバー月数
                  </p>
                  <p className={cn("font-bold tabular-nums", isSummaryStuck ? "text-xs" : "text-sm")}>
                    <span className={coveredMonthCount < 6 ? "text-muted-foreground" : "text-primary"}>
                      {coveredMonthCount}
                    </span>
                    <span className="text-xs text-muted-foreground">/12ヶ月</span>
                  </p>
                  {heldOnlyMonthCount > 0 && !isSummaryStuck && (
                    <p className="text-[10px] text-muted-foreground">うち保有{heldOnlyMonthCount}ヶ月</p>
                  )}
                </div>
              </div>

              {/* 来年度候補サマリー(ghostがあれば) */}
              {cal.ghost.length > 0 && (
                <p className="mb-3 text-xs text-muted-foreground">
                  💡 来年度の追加候補: 合計{formatYen(cal.ghostTotalInvestment)}（年間{formatYen(cal.ghostAnnualValue)}相当）
                </p>
              )}

              {cal.confirmedYutaiCount <= 3 && (
                <p className="mb-3 text-xs text-accent font-medium">
                  💡 もっとカテゴリを選ぶか予算を増やすと年間カレンダーが充実します
                </p>
              )}
            </>
          ) : (
            <div className="mb-4 rounded-lg bg-background p-4 text-center">
              <p className="text-sm text-muted-foreground">
                予算 {formatInvestmentLabel(budget)} では確定できる優待がありません
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                スライダーを右に動かして予算を増やしてみてください
              </p>
            </div>
          )}

          {/* 月別カレンダー */}
          <p className="mb-2 text-xs text-muted-foreground">
            すでに持っている銘柄にチェックを入れると、提案から外して「保有済み」として扱います。✕を押すと興味なしとして除外し、他の候補に差し替えます
          </p>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month) => {
              const confirmedEntries = cal.confirmed.filter((e) => e.month === month);
              const ghostEntries = cal.ghost.filter((e) => e.month === month);
              const heldForMonth = heldCalendarEntries.get(month) ?? [];
              const hasConfirmed = confirmedEntries.length > 0;
              const hasGhost = ghostEntries.length > 0;
              const isHeldCovered = heldForMonth.length > 0;
              const isEmpty = !hasConfirmed && !hasGhost && !isHeldCovered;

              // 候補がない月はカードを圧縮し、月名のみを控えめに表示する
              if (isEmpty) {
                return (
                  <div key={month} className="rounded-2xl bg-muted/40 px-3 py-1.5 text-center">
                    <p className="text-xs font-medium text-muted-foreground">{month}月</p>
                  </div>
                );
              }

              return (
                <div key={month} className="glass-card px-4 py-3">
                  <p className="mb-1.5 text-sm font-semibold">{month}月</p>
                  <div className="space-y-2">
                    {/* 保有済み銘柄 */}
                    {isHeldCovered && (
                      <div className="space-y-2">
                        {heldForMonth.map((y) => (
                          <div key={`h-${y.code}`} className="flex items-start gap-2">
                            <input
                              type="checkbox"
                              checked
                              onChange={() => toggleHeld(y)}
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-stone-600"
                              aria-label={`${y.name}の保有設定を解除`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-1.5">
                                <Link prefetch={false}
                                  href={`/stocks/${y.code}`}
                                  className="text-sm text-muted-foreground hover:underline"
                                >
                                  {y.name}
                                </Link>
                                <span className="text-xs text-muted-foreground">
                                  ({y.code}・権利確定{formatRightsMonths(y.rightsMonths)})
                                </span>
                              </div>
                              <p className="line-clamp-2 text-xs text-muted-foreground/80 sm:line-clamp-1">
                                {y.description}
                              </p>
                            </div>
                            <span className="mt-0.5 shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary/80">
                              保有済み
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 確定銘柄 */}
                    {hasConfirmed && (
                      <div className="space-y-2">
                        {confirmedEntries.map((entry, idx) => (
                          <div key={`c-${entry.yutai.id}-${idx}`} className="flex items-start gap-2">
                            <input
                              type="checkbox"
                              checked={false}
                              onChange={() => toggleHeld(entry.yutai)}
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-stone-600"
                              aria-label={`${entry.yutai.name}を保有済みに設定`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-1.5">
                                <Link prefetch={false}
                                  href={`/stocks/${entry.yutai.code}`}
                                  className="text-sm font-medium hover:underline"
                                >
                                  {entry.yutai.name}
                                </Link>
                                <span className="text-xs font-normal text-muted-foreground">
                                  ({entry.yutai.code}・権利確定{formatRightsMonths(entry.yutai.rightsMonths)})
                                </span>
                              </div>
                              <p className="line-clamp-2 text-xs text-muted-foreground sm:line-clamp-1">
                                {entry.yutai.description}
                              </p>
                            </div>
                            <div className="mt-0.5 flex shrink-0 items-center gap-1">
                              <span className="font-semibold text-primary tabular-nums">
                                {formatYen(entry.yutai.annualValue)}
                              </span>
                              <button
                                type="button"
                                onClick={() => dismiss(entry.yutai.code)}
                                className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                                aria-label={`${entry.yutai.name}を興味なしにして他の候補に差し替える`}
                                title="興味なし・他の候補に差し替える"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* ゴースト銘柄(確定がない月にのみ表示) */}
                    {!hasConfirmed && hasGhost && (
                      <div className="space-y-2">
                        {ghostEntries.map((entry, idx) => (
                          <div key={`g-${entry.yutai.id}-${idx}`} className="space-y-0.5">
                            <p className="text-[10px] text-muted-foreground">
                              💡 来年度の追加候補
                            </p>
                            <div className="flex items-start gap-2">
                              <input
                                type="checkbox"
                                checked={false}
                                onChange={() => toggleHeld(entry.yutai)}
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-stone-600"
                                aria-label={`${entry.yutai.name}を保有済みに設定`}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline gap-x-1.5">
                                  <Link prefetch={false}
                                    href={`/stocks/${entry.yutai.code}`}
                                    className="text-xs text-muted-foreground hover:underline"
                                  >
                                    {entry.yutai.name}
                                  </Link>
                                  <span className="text-xs text-muted-foreground">
                                    ({entry.yutai.code}・権利確定{formatRightsMonths(entry.yutai.rightsMonths)})
                                  </span>
                                </div>
                                <p className="line-clamp-2 text-xs text-muted-foreground sm:line-clamp-1">
                                  {entry.yutai.description}
                                </p>
                              </div>
                              <div className="mt-0.5 flex shrink-0 items-center gap-1">
                                <span className="text-xs tabular-nums text-muted-foreground">
                                  {formatYen(entry.yutai.approxInvestment)}
{/* 株価の日付 */}<span className="block text-[11px] font-normal text-muted-foreground">{formatPriceBasisDate(entry.yutai)}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => dismiss(entry.yutai.code)}
                                  className="shrink-0 rounded p-0.5 text-muted-foreground/40 hover:bg-muted hover:text-foreground transition-colors"
                                  aria-label={`${entry.yutai.name}を興味なしにして他の候補に差し替える`}
                                  title="興味なし・他の候補に差し替える"
                                >
                                  <X className="size-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            ※ 権利確定月は{DATA_LAST_UPDATED_JP}時点の情報。権利確定後、実際に優待品が届くまでには通常2〜4ヶ月程度かかります(企業により異なります)。実際の優待発送は各企業の方針により異なりますので、詳細は各企業のIR情報をご確認ください。
          </p>
        </section>
      )}

      {/* ── 長期プラン(任意): 5年/10年かけての投資カレンダー ── */}
      {multiYearPlan && (
        <section className="rounded-xl border-2 border-accent bg-accent/5 p-4">
          <div className="mb-3">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              🗓️ {multiYearPlan.planYears}年プランの投資カレンダー
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              総額{formatInvestmentLabel(multiYearPlan.totalBudget)}を{multiYearPlan.planYears}年に分けて、
              無理のないペースで優待カレンダーを完成させる計画です。急いで一度に揃える必要はありません。
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              年間の推奨予算: 約{formatInvestmentLabel(multiYearPlan.recommendedAnnualBudget)}
              (総額 ÷ {multiYearPlan.planYears}年、1万円単位で計算)
            </p>
          </div>

          <div className="space-y-1.5">
            {multiYearPlan.years.map((yearEntry) => {
              const newYutaiCodes = new Set(yearEntry.newEntries.map((e) => e.yutai.code));
              const newYutaiList = Array.from(newYutaiCodes).map(
                (code) => yearEntry.newEntries.find((e) => e.yutai.code === code)!.yutai
              );
              return (
                <details
                  key={yearEntry.year}
                  className="rounded-lg border border-border bg-background overflow-hidden"
                  open={yearEntry.year <= 2}
                >
                  <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-2 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                    <span className="text-sm font-semibold">{yearEntry.year}年目</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      {newYutaiList.length > 0 ? `新規${newYutaiList.length}銘柄` : "新規なし"}
                      <span className="font-medium text-accent">
                        累計{yearEntry.cumulativeCoveredMonths}/12ヶ月
                      </span>
                    </span>
                  </summary>
                  <div className="border-t border-border px-3 py-2.5 space-y-2">
                    {newYutaiList.length > 0 ? (
                      <ul className="space-y-1">
                        {newYutaiList.map((yutai) => (
                          <li key={yutai.code} className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate">
                              {yutai.name}
                              <span className="ml-1 text-muted-foreground">
                                (権利確定{formatRightsMonths(yutai.rightsMonths)})
                              </span>
                            </span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">
                              {formatYen(yutai.approxInvestment)}
{/* 株価の日付 */}<span className="block text-[11px] font-normal text-muted-foreground">{formatPriceBasisDate(yutai)}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        この年は新たに買い足す候補がありません(予算に余裕があれば翌年に繰り越します)
                      </p>
                    )}
                    <div className="flex justify-between border-t border-border pt-2 text-xs text-muted-foreground">
                      <span>この年の投資額: {formatYen(yearEntry.yearInvestment)}</span>
                      <span>累計投資額: {formatYen(yearEntry.cumulativeInvestment)}</span>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>

          <div className="mt-3 rounded-lg bg-background p-3 text-center">
            <p className="text-xs text-muted-foreground">
              {multiYearPlan.planYears}年後の見込み
            </p>
            <p className="mt-1 text-sm font-bold">
              <span className="text-accent">{multiYearPlan.finalCoveredMonths}/12ヶ月</span>
              カバー・年間優待価値{" "}
              <span className="text-accent">{formatYen(multiYearPlan.finalAnnualValue)}</span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              累計投資額: 約{formatInvestmentLabel(multiYearPlan.finalInvestment)}
            </p>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            ※ この長期プランは入力された総額をもとにした目安の試算です。実際の株価変動・優待制度の変更により想定通りに進まない場合があります。投資判断はご自身の責任で行ってください。
          </p>
        </section>
      )}

      {/* ── カテゴリ別サマリー ── */}
      {hasAnyResults && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            厳選{totalUnique}銘柄で削減できる見込み額
          </p>
          <p className="text-3xl font-bold text-primary tabular-nums">
            年間 {formatYen(totalSavings)}
          </p>
          <p className="text-xs text-muted-foreground">
            必要投資額の合計: 約{Math.round(totalInvestment / 10000)}万円
          </p>
          <p className="text-xs text-muted-foreground text-center mt-2">
            優待情報の取得日: {DATA_LAST_UPDATED_JP} | 全銘柄共通
          </p>
        </div>
      )}

      {/* ── 全カテゴリ該当なし ── */}
      {!hasAnyResults && visibleBudgetCandidates.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">
            選んだ出費カテゴリに該当する優待銘柄が見つかりませんでした。他のカテゴリも試してみてください。
          </p>
        </div>
      )}

      {/* ── カテゴリ別セクション ── */}
      {visibleGroupedResults.map(({ category, results }) => {
        const isCarCategory = category === CAR_EXPENSE_CATEGORY;
        const isEvUser = vehicleType === "ev";

        if (results.length === 0 && !(isEvUser && isCarCategory)) return null;

        const topResults = results.slice(0, perCategoryLimit);
        const sectionTotal = topResults.reduce((sum, r) => sum + r.annualSavings, 0);

        const categoryTagDefs = PREFERENCE_TAGS[category as ExpenseCategory] ?? [];
        const selectedTagsForCategory = categoryTagDefs.filter((t) =>
          preferenceTags.includes(t.id)
        );
        const limitedTagInfos = selectedTagsForCategory
          .map((t) => ({ tag: t, count: preferenceTagCounts[t.id] ?? 0 }))
          .filter(({ count }) => count > 0 && count <= 2);
        const emptyTagInfos = selectedTagsForCategory.filter(
          (t) => (preferenceTagCounts[t.id] ?? 0) === 0
        );

        return (
          <section key={category}>
            <div className="mb-4 border-b-2 border-primary pb-2">
              <h2 className="text-lg font-bold">{category}</h2>
              {topResults.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  上位{topResults.length}銘柄で年間 {formatYen(sectionTotal)} 削減見込み
                </p>
              )}
            </div>

            {emptyTagInfos.length > 0 && (
              <div className="mb-4 rounded-xl border border-border bg-card p-4 space-y-1.5">
                <p className="text-sm font-medium">
                  {emptyTagInfos.map((t) => `${t.emoji} ${t.label}`).join("・")}関連の優待は現状ありません
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {emptyTagInfos.map((t) => t.label).join("・")}に特化した優待は、当アプリの収録範囲では現状確認できていません。
                  銘柄データが充実次第、追加予定です。関連する一般的な優待を下に提案します。
                </p>
              </div>
            )}

            {limitedTagInfos.length > 0 && (
              <div className="mb-4 rounded-xl border border-amber-300/50 bg-amber-50 dark:bg-amber-950/20 p-3 space-y-1.5">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                  この嗜好に該当する優待は限定的です
                </p>
                <ul className="space-y-0.5">
                  {limitedTagInfos.map(({ tag, count }) => (
                    <li key={tag.id} className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                      <span>{tag.emoji}</span>
                      <span>{tag.label}</span>
                      <span className="text-amber-600/70 dark:text-amber-500/70">({count}件)</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-amber-600 dark:text-amber-500">
                  関連する優待を提案しますが、お探しの分野は現状の銘柄数では選択肢が少ない状態です。
                </p>
              </div>
            )}

            {isEvUser && isCarCategory && (
              <div className="mb-4 rounded-xl border-2 border-primary/40 bg-primary/5 p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <span className="text-lg leading-none mt-0.5">🔌</span>
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold">EVの充電費を下げる株主優待は、現状ありません</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      EV・PHVの充電費を直接下げる株主優待を、2026年5月時点で調査しましたが、見つかりませんでした。
                      石油元売り(ENEOS・出光等)の優待はガソリン給油の割引で、EVには使えません。
                      電力会社や充電サービス事業者の株主優待も確認しましたが、充電費が安くなる銘柄はありませんでした。
                    </p>
                    <div className="rounded-lg bg-background/60 p-2.5 text-xs leading-relaxed">
                      <p className="font-medium mb-1">💡 EV充電費を下げるには</p>
                      <p className="text-muted-foreground">
                        充電費の削減は「株主優待」ではなく「電気料金プラン」の領域です。
                        自宅充電なら、深夜帯が割安になるEV向け電力プラン(各電力会社が提供)の見直しが効果的です。
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isEvUser && isCarCategory && topResults.length > 0 && (
              <p className="mb-3 text-sm font-medium text-muted-foreground">
                EVでも使える車関連の優待
              </p>
            )}
            {isEvUser && isCarCategory && topResults.length === 0 && (
              <p className="rounded-lg border border-border bg-card p-3 text-center text-sm text-muted-foreground">
                現在、EVでも使える車関連の優待は準備中です
              </p>
            )}

            <ul className="space-y-3" aria-label={`${category}の優待銘柄`}>
              {topResults.map(({ yutai, matchReason, annualSavings }, idx) => {
                const yutaiInferredTags = inferPreferenceTags(yutai);
                const matchedPreferenceTags = preferenceTags.filter((t) =>
                  yutaiInferredTags.includes(t)
                );

                return (
                  <li key={yutai.id}>
                    <Card>
                      <CardHeader className="pb-3">
                        <div className="flex items-start gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                            {idx + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <CardTitle className="text-lg leading-snug">{yutai.name}</CardTitle>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              証券コード {yutai.code}
                              {" · "}
                              {isVerifiedYutai(yutai) ? (
                                <span className="text-green-600 dark:text-green-400">
                                  ✓ 検証済み({yutai.lastVerified.replace(/-/g, "/").slice(2)}時点)
                                </span>
                              ) : (
                                <span>⚠ 参考情報</span>
                              )}
                            </p>
                            {matchedPreferenceTags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {matchedPreferenceTags.map((tagId) => {
                                  const info = findTagInfo(tagId);
                                  return info ? (
                                    <span
                                      key={tagId}
                                      className="inline-flex items-center gap-0.5 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                                    >
                                      {info.emoji} {info.label}
                                    </span>
                                  ) : null;
                                })}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => dismiss(yutai.code)}
                            className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            aria-label={`${yutai.name}を興味なしにして提案から外す`}
                          >
                            <X className="size-3.5" />
                            興味なし
                          </button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="rounded-lg bg-primary/10 px-4 py-4 text-center">
                          <p className="text-xs text-muted-foreground">年間出費削減見込み</p>
                          <p className="text-3xl font-bold text-primary tabular-nums">
                            {formatYen(annualSavings)}
                          </p>
                        </div>

                        {householdSize >= 2 && (
                          <FamilyShareBox yutai={yutai} householdSize={householdSize} />
                        )}

                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-xs text-muted-foreground">必要投資額</p>
                            <p className="font-semibold tabular-nums">{formatYen(yutai.approxInvestment)}
{/* 株価の日付 */}<span className="block text-[11px] font-normal text-muted-foreground">{formatPriceBasisDate(yutai)}</span></p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">優待利回り</p>
                            <p className="font-semibold tabular-nums">{formatYieldPercent(yutai)}</p>
                          </div>
                        </div>

                        <p className="text-sm text-muted-foreground">{matchReason}</p>
                        <p className="text-sm">{yutai.description}</p>

                        <div className="flex justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                          <span>権利確定: {yutai.rightsMonths.map((m) => `${m}月`).join("・")}</span>
                          <span>取得日: {yutai.lastVerified}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>

            {householdSize >= 2 && (
              <p className="mt-3 text-xs text-muted-foreground">
                ※家族分散は各自の投資判断と合意のもとで行ってください。優待の利用可否は各企業の規約をご確認ください。
              </p>
            )}
          </section>
        );
      })}

      {/* ── シェア・コピーボタン ── */}
      {cal.confirmedYutaiCount > 0 && (
        <ShareSection
          shareText={shareText}
          shareTextShort={shareTextShort}
          shareUrl={shareUrl}
        />
      )}

      {/* ── アフィリエイトバナー(1ページ1本・本文の後) ── */}
      {visibleBudgetCandidates.length > 0 && (
        <section className="space-y-2" aria-label="証券口座のご案内">
          <h2 className="text-base font-bold">証券口座をお持ちでない方へ</h2>
          <AffiliateBanner />
        </section>
      )}

      <div className="pb-4">
        <Link
          href="/onboarding"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
        >
          条件を変える
        </Link>
        {/* 入力内容を消してオンボーディングに戻る操作は、ヘッダーではなくこのページ内にだけ置く */}
        <div className="mt-3 text-center">
          <ResetLink />
        </div>
      </div>
    </div>
  );
}
