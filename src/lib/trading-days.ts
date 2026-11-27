// 営業日・権利付最終日の計算。掲載データに依存しないため、ブラウザ側の部品からも読み込める。

function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}

/**
 * 取引所・振替の休業日として扱う日。土日に加え、毎年必ず休業になる年末年始(12/31〜1/3)を含める。
 * 12月は月末が必ず休業日に重なるため、これを除かないと12月の権利付最終日が毎年1営業日遅く出る。
 * それ以外の祝日(春分の日など年によって日付が変わるもの)は持たない。
 */
function isNonBusinessDay(d: Date): boolean {
  if (isWeekend(d)) return true;
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return (m === 12 && day === 31) || (m === 1 && day <= 3);
}

/**
 * その月の権利付最終日(この日までに買えば基準日の株主名簿に載る)を概算する。
 *
 * 基準日は月末、受渡は T+2 のため 権利付最終日 = 月末営業日の2営業日前。
 * 休業日は土日と年末年始(12/31〜1/3)だけを考慮する。それ以外の祝日が月末に重なる月は実際より1〜2日遅く出る。
 * あくまで「今から買って間に合うか」の目安として使う。
 */
export function rightsLastTradingDay(year: number, month: number): Date {
  // 月末から土日を遡って月末営業日を求める
  const cursor = new Date(year, month, 0);
  while (isNonBusinessDay(cursor)) cursor.setDate(cursor.getDate() - 1);
  // そこから2営業日前へ
  for (let i = 0; i < 2; i++) {
    cursor.setDate(cursor.getDate() - 1);
    while (isNonBusinessDay(cursor)) cursor.setDate(cursor.getDate() - 1);
  }
  return cursor;
}
