// 優待データの判定・表示用の純粋関数(データ本体 yutai-data.ts から分離)。
import type { Yutai } from "@/lib/yutai-types";

/**
 * 必要投資額・利回りの株価基準日の表示文字列。
 * 記録がない場合は日付を作らず「未記録」、自動取得できない銘柄は「(自動更新対象外)」を併記する
 * (週次更新で新しくならないことを利用者が判断できるようにするため)。
 */
export function formatPriceBasisDate(yutai: Yutai): string {
  const [y, m, d] = (yutai.priceUpdatedAt ?? "").split("-").map(Number);
  const date = d ? `${y}年${m}月${d}日終値` : "未記録";
  return yutai.priceAutoUpdate === false ? `${date}（自動更新対象外）` : date;
}

export function isVerifiedYutai(yutai: Yutai): boolean {
  return yutai.sourceType === "ir";
}

export function isAbolishedYutai(yutai: Yutai): boolean {
  return yutai.status === "abolished";
}

/** 継続保有の到達時に1回だけ受け取れる優待を持つか(年換算の対象外) */
export function hasOneTimeBenefit(yutai: Yutai): boolean {
  return (yutai.oneTimeBenefits?.length ?? 0) > 0;
}

/** 毎年受け取れる優待があり、年間優待価値・利回りを算出できる銘柄 */
export function isAnnualizedYutai(yutai: Yutai): boolean {
  return !isAbolishedYutai(yutai) && yutai.annualValue > 0;
}

/** 現在、何らかの株主優待を実施している銘柄(年換算できるもの + 単発のもの) */
export function hasActiveYutai(yutai: Yutai): boolean {
  return isAnnualizedYutai(yutai) || (!isAbolishedYutai(yutai) && (hasOneTimeBenefit(yutai) || yutai.annualValueUnavailable === true));
}

