import { benefitKindOf } from "@/lib/article-stats";
import type { Yutai } from "@/lib/yutai-data";

// /stocks の追加絞り込み・並べ替え(URL クエリで表現し、ブラウザ側で適用する)。

export const BUDGET_BANDS = [
  { key: "5", label: "〜5万円", max: 50_000 },
  { key: "10", label: "〜10万円", max: 100_000 },
  { key: "30", label: "〜30万円", max: 300_000 },
  { key: "50", label: "〜50万円", max: 500_000 },
  { key: "100", label: "〜100万円", max: 1_000_000 },
  { key: "over", label: "100万円超", max: Infinity },
] as const;
export type BudgetKey = (typeof BUDGET_BANDS)[number]["key"];

/** 予算帯。〜X万円は「前の帯の上限を超え、X万円以下」 */
export function budgetBandOf(investment: number): BudgetKey {
  return BUDGET_BANDS.find((b) => investment <= b.max)!.key;
}

export const SHARE_BANDS = [
  { key: "100", label: "100株", test: (n: number) => n <= 100 },
  { key: "200", label: "200〜900株", test: (n: number) => n > 100 && n < 1000 },
  { key: "1000", label: "1,000株〜", test: (n: number) => n >= 1000 },
] as const;
export type ShareKey = (typeof SHARE_BANDS)[number]["key"];

export const SORT_OPTIONS = [
  { key: "value", label: "年間価値" },
  { key: "yield", label: "利回り" },
  { key: "invest", label: "必要投資額" },
  { key: "month", label: "権利確定月" },
  { key: "code", label: "コード" },
] as const;
export type SortKey = (typeof SORT_OPTIONS)[number]["key"];

export type HoldKey = "with" | "without";

export type ExtraFilters = {
  budget: BudgetKey | null;
  shares: ShareKey | null;
  kind: string | null;
  hold: HoldKey | null;
  sort: SortKey;
};

export const DEFAULT_EXTRA: ExtraFilters = { budget: null, shares: null, kind: null, hold: null, sort: "value" };

/** 継続保有の条件がある銘柄(表示ラベルまたは連続記録回数の要件がある) */
export function hasHoldingCondition(y: Yutai): boolean {
  return Boolean(y.holdingRequirement) || (y.requiredConsecutiveRecords ?? 1) > 1;
}

const pick = <T extends string>(v: string | null, keys: readonly T[]): T | null =>
  v !== null && (keys as readonly string[]).includes(v) ? (v as T) : null;

/** 未検証の文字列から条件を作る。不正な値は無視する */
export function parseExtra(q: Record<string, string | null>, kindKeys: readonly string[]): ExtraFilters {
  return {
    budget: pick(q.budget ?? null, BUDGET_BANDS.map((b) => b.key)),
    shares: pick(q.shares ?? null, SHARE_BANDS.map((b) => b.key)),
    kind: pick(q.kind ?? null, kindKeys),
    hold: pick(q.hold ?? null, ["with", "without"] as const),
    sort: pick(q.sort ?? null, SORT_OPTIONS.map((o) => o.key)) ?? "value",
  };
}

export function applyExtra(list: Yutai[], f: ExtraFilters): Yutai[] {
  return list.filter(
    (y) =>
      (!f.budget || budgetBandOf(y.approxInvestment) === f.budget) &&
      (!f.shares || SHARE_BANDS.find((b) => b.key === f.shares)!.test(y.minShares)) &&
      (!f.kind || benefitKindOf(y)?.key === f.kind) &&
      (!f.hold || hasHoldingCondition(y) === (f.hold === "with"))
  );
}

/** 並べ替え。value/yield は降順、invest/month/code は昇順。同値は年間価値の降順 */
export function sortYutai(list: Yutai[], sort: SortKey): Yutai[] {
  const firstMonth = (y: Yutai) => Math.min(...y.rightsMonths, 13);
  const cmp: Record<SortKey, (a: Yutai, b: Yutai) => number> = {
    value: (a, b) => b.annualValue - a.annualValue,
    yield: (a, b) => b.annualValue / (b.approxInvestment || 1) - a.annualValue / (a.approxInvestment || 1),
    invest: (a, b) => a.approxInvestment - b.approxInvestment,
    month: (a, b) => firstMonth(a) - firstMonth(b),
    code: (a, b) => a.code.localeCompare(b.code),
  };
  return [...list].sort((a, b) => cmp[sort](a, b) || b.annualValue - a.annualValue);
}
