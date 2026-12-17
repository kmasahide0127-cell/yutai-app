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

