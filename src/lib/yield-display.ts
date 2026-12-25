import { LIMITED_TERM } from "@/lib/swipe-status";
import type { Yutai } from "@/lib/yutai-data";

/**
 * 利回りの表示文字列(単位つき)。
 * yieldPercent は小数第1位に丸めて保存しているため、0.05%未満は 0、0.05〜0.1%も 0.1 になり「0%」と表示されてしまう。
 * 表示用には年間価値÷投資額から計算し直し、極端に低い場合は丸めずに下限表記にする。
 *   calc = annualValue / approxInvestment × 100
 *   calc < 0.05 → "0.05%未満" / 0.05 ≦ calc < 0.1 → 小数第2位まで / それ以外 → 保存値をそのまま表示
 */
export function formatYieldPercent(y: Pick<Yutai, "yieldPercent" | "annualValue" | "approxInvestment" | "annualValueUnavailable"> & { code?: string }): string {
  if (y.annualValueUnavailable) return "算出不可";
  // 無料期間が限られる優待は、毎年の利回りに見えないように添え書きする
  if (y.code && LIMITED_TERM[y.code]) return `${y.yieldPercent}%(期間限定の無料分)`;
  if (y.annualValue > 0 && y.approxInvestment > 0) {
    const calc = (y.annualValue / y.approxInvestment) * 100;
    if (calc < 0.05) return "0.05%未満";
    if (calc < 0.1) return `${calc.toFixed(2)}%`;
  }
  return `${y.yieldPercent}%`;
}
