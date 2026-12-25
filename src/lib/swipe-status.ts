// 終わる予定の優待・期間限定の優待・使うのに必要な買い物額(銘柄コードごと)。
// 値(yutai-data.ts)は変えず、表示と /swipe の対象だけをここで調整する。

/** 終了予定の記載があるが廃止は確定していないもの。/swipe に出さず、お気に入りでは「終了予定」と表示する */
export const ENDING_SOON: Record<string, string> = {
  "7522": "TOBが成立した場合は優待廃止(2026年12月25日時点で結果は未確認)",
  "3608": "2027年2月25日に上場廃止予定。TSIの優待は2027年2月28日までの基準日分",
  "8331": "2027年3月30日に上場廃止予定。共同持株会社の優待は協議中",
  "1333": "期間限定の制度(2028年3月末基準まで)",
};

/** 無料期間が限られる優待。1年分の利回りとして扱わない */
export const LIMITED_TERM: Record<string, string> = {
  "4755": "第30期の制度で、無料は期間限定(6ヶ月、条件を満たすと最大12ヶ月)。毎年続くことを示すものではありません",
};

/**
 * 「N円ごとに1枚」の割引券を最低株数で使い切るのに必要な年間の買い物額。
 *   必要額 = 年間の枚数 × 1枚を使うのに必要な買い物額
 */
export const COUPON_SPEND: Record<string, { count: number; per: number; face: number; ifChosen?: true }> = {
  "7522": { count: 16, per: 2000, face: 500 },
  "9831": { count: 3, per: 1000, face: 500 },
  "417A": { count: 20, per: 1000, face: 100 },
  "2653": { count: 100, per: 1000, face: 100 },
  "4680": { count: 4, per: 1000, face: 500 },
  "2678": { count: 8, per: 501, face: 500 },
  "8278": { count: 60, per: 1000, face: 100, ifChosen: true },
  "7520": { count: 60, per: 1000, face: 100, ifChosen: true },
  "8198": { count: 50, per: 1000, face: 100, ifChosen: true },
  "3222": { count: 60, per: 1000, face: 100, ifChosen: true },
};

export function couponSpendText(code: string): string | null {
  const s = COUPON_SPEND[code];
  if (!s) return null;
  const total = (s.count * s.per).toLocaleString("ja-JP");
  return `${s.ifChosen ? "券を選んだ場合、" : ""}${s.face}円券${s.count}枚は年${total}円分の買い物で使い切り`;
}
