import { nextRightsLastTradingDay } from "@/lib/stock-guide";
import type { Yutai } from "@/lib/yutai-types";

export type Deadline = { yutai: Yutai; cum: Date; cumText: string; recordLabel: string; daysLeft: number };

/**
 * 今日から days 日以内に権利付最終日が来る銘柄(近い順)。
 *   daysLeft = 権利付最終日 − 今日(日数。当日は0)
 */
export function upcomingDeadlines(list: Yutai[], today: Date = new Date(), days = 60): Deadline[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const out: Deadline[] = [];
  for (const y of list) {
    const n = nextRightsLastTradingDay(y, start);
    if (!n) continue;
    const daysLeft = Math.round((n.cum.getTime() - start.getTime()) / 86_400_000);
    if (daysLeft <= days) out.push({ yutai: y, cum: n.cum, cumText: n.cumText, recordLabel: n.recordLabel, daysLeft });
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft);
}

/** 保有銘柄の月別カレンダー(index 0 = 1月)と合計 */
export function summarizeHoldings(list: Yutai[]) {
  const months: Yutai[][] = Array.from({ length: 12 }, () => []);
  for (const y of list) for (const m of y.rightsMonths) months[m - 1].push(y);
  return {
    months,
    coveredMonths: months.filter((m) => m.length > 0).length,
    totalAnnualValue: list.reduce((t, y) => t + y.annualValue, 0),
    totalInvestment: list.reduce((t, y) => t + y.approxInvestment, 0),
  };
}
