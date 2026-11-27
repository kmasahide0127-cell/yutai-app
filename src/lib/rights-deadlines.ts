// トップの「今月の権利付最終日が近い銘柄」用。
//
// 権利付最終日は銘柄ページと同じ rightsLastTradingDay(基準日=月末、その2営業日前。土日と年末年始を除外・それ以外の祝日は考慮しない)
// で求める。別の計算を持つとページ間で日付が食い違うため、必ずこれを使う。
//
// ページは静的に書き出すため、一覧はブラウザで閲覧日を起点に計算し直す。そのため計算部分は
// 掲載データに依存させず、サーバー側で必要な項目だけに絞った RightsDeadlineSource を受け取る。
//
// 制約(CLAUDE.md「法的境界」「行動経済学レイヤー」): 日程の確認用の一覧にとどめる。
// 並び順は日付の近い順だけで、利回りなど「買うべき」と読める順位づけはしない。

import { rightsLastTradingDay } from "@/lib/trading-days";

export type RightsDeadlineSource = {
  code: string;
  name: string;
  /** 優待の基準日の月(1〜12) */
  rightsMonths: number[];
  /** 継続保有条件がある(今回の基準日だけでは優待の対象にならない場合がある) */
  hasHoldingRequirement: boolean;
};

export type RightsDeadlineGroup = {
  year: number;
  month: number;
  /** 権利付最終日(ローカル時刻の0時) */
  lastTradingDay: Date;
  items: RightsDeadlineSource[];
};

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * 今月・来月が基準日の銘柄を、権利付最終日の近い順(今月 → 来月)に返す。
 * 今月分は権利付最終日が今日以降のときだけ含める(過ぎた分は今回の対象にならないため)。
 * 同じ月の銘柄は権利付最終日が同じになるため、月の中は銘柄コード順に並べる。
 * 呼び出し側は優待を実施中の銘柄だけを渡す。
 */
export function listUpcomingRightsDeadlines(
  today: Date,
  sources: RightsDeadlineSource[]
): RightsDeadlineGroup[] {
  const base = startOfDay(today);
  return [0, 1].map((offset) => {
    const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
    const year = first.getFullYear();
    const month = first.getMonth() + 1;
    const lastTradingDay = rightsLastTradingDay(year, month);
    const items =
      lastTradingDay < base
        ? []
        : sources.filter((s) => s.rightsMonths.includes(month)).sort((a, b) => a.code.localeCompare(b.code));
    return { year, month, lastTradingDay, items };
  });
}
