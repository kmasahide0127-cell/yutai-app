// with { type: "json" } は Node で直接実行する scripts(OGP生成)から読むために必要
import holidayData from "../../data/jpx-holidays.json" with { type: "json" };

// 東証の休業日(出典・取得日・対象期間は data/jpx-holidays.json に記録)。
const HOLIDAYS = new Set<string>(holidayData.holidays.map((h) => h.date));
const PERIOD_START = holidayData.periodStart;
const PERIOD_END = holidayData.periodEnd;

/** 休業日データが対象とする年の範囲(本文の表示用。データ更新に追従させる) */
export const HOLIDAY_YEARS = `${PERIOD_START.slice(0, 4)}〜${PERIOD_END.slice(0, 4)}`;

/** YYYY-MM-DD(ローカル日付。toISOString はUTCにずれるため使わない) */
function ymd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 休業日データの対象期間内か。期間外の日付は土日と年末年始のみ除外した「概算」になる */
export function isCoveredByHolidayData(d: Date): boolean {
  const s = ymd(d);
  return s >= PERIOD_START && s <= PERIOD_END;
}

/** 東証の営業日か(土日と JPX 公式の休業日一覧に載る日は営業日ではない) */
export function isBusinessDay(d: Date): boolean {
  const day = d.getDay();
  if (day === 0 || day === 6) return false;
  // 年末年始(12/31〜1/3)は毎年の休業日。休業日データの期間外でも除外しないと、12月の権利付最終日が後ろにずれる
  const md = ymd(d).slice(5);
  if (md === "12-31" || md <= "01-03") return false;
  return !HOLIDAYS.has(ymd(d));
}

/** d の翌営業日 */
export function nextBusinessDay(d: Date): Date {
  const n = new Date(d);
  do n.setDate(n.getDate() + 1);
  while (!isBusinessDay(n));
  return n;
}

/** d 以前で最も新しい営業日(d が営業日なら d) */
export function lastBusinessDayOnOrBefore(d: Date): Date {
  const n = new Date(d);
  while (!isBusinessDay(n)) n.setDate(n.getDate() - 1);
  return n;
}

/**
 * 基準日(権利確定日)から権利付最終日を求める。受渡は約定日から2営業日後(T+2)。
 * 受渡日が基準日以前になる最後の約定日 = 基準日以前の最終営業日から2営業日前。
 *   基準日が営業日(例: 2027-03-31 水)なら 2027-03-29 月
 *   基準日が休業日(例: 2026-12-31 木)なら 最終営業日 12-30 の2営業日前 = 12-28 月
 *     (12-29 に買うと受渡は年明け 1-4 になり、12-31 の名簿に間に合わない)
 */
export function rightsLastTradingDayFor(recordDate: Date): Date {
  const cursor = lastBusinessDayOnOrBefore(recordDate);
  for (let i = 0; i < 2; i++) {
    cursor.setDate(cursor.getDate() - 1);
    while (!isBusinessDay(cursor)) cursor.setDate(cursor.getDate() - 1);
  }
  return cursor;
}
