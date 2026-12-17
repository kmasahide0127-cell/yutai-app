// 分析記事(/articles)の集計ロジック。掲載データ(YUTAI_LIST)だけから計算する純粋関数。
//
// 記事の本文に件数・金額・割合を直書きしないため、ここで算出した値を本文に埋め込む
// (データ更新のたびに記事の数字が古くなるのを防ぐ)。入力は引数で受け取り、テストでは架空の銘柄で検証する。
// 「利回り」は yutai-data.ts の yieldPercent(年間優待価値 ÷ 必要投資額 × 100)をそのまま使う。配当は含まない。

import type { Yutai } from "@/lib/yutai-data";
import { hasActiveYutai, isAnnualizedYutai, isAbolishedYutai } from "@/lib/yutai-data";
import { EXPENSE_CATEGORIES, yutaiMatchesExpense, type ExpenseCategory } from "@/lib/matching";

export type Band = { label: string; min: number; max: number };
export type BandCount = { label: string; count: number; share: number };

/** 中央値(偶数個は中央2つの平均)。空配列は null */
export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** 四分位点(線形補間。q は 0〜1) */
export function quantile(values: number[], q: number): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export function mean(values: number[]): number | null {
  return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
}

/** min 以上 max 未満の区間に値を振り分けて件数と割合を返す */
export function bucketize(values: number[], bands: Band[]): BandCount[] {
  const total = values.length;
  return bands.map((b) => {
    const count = values.filter((v) => v >= b.min && v < b.max).length;
    return { label: b.label, count, share: total === 0 ? 0 : count / total };
  });
}

export function pct(part: number, whole: number): number {
  return whole === 0 ? 0 : (part / whole) * 100;
}

/** 優待実施中(年換算できる + 単発のみ)の銘柄 */
export function activeList(list: Yutai[]): Yutai[] {
  return list.filter(hasActiveYutai);
}

/** 年間優待価値を算出できる銘柄(利回りの集計対象) */
export function annualizedList(list: Yutai[]): Yutai[] {
  return list.filter(isAnnualizedYutai);
}

// ── 利回りの分布 ───────────────────────────────
export const YIELD_BANDS: Band[] = [
  { label: "0.5%未満", min: 0, max: 0.5 },
  { label: "0.5〜1%", min: 0.5, max: 1 },
  { label: "1〜2%", min: 1, max: 2 },
  { label: "2〜3%", min: 2, max: 3 },
  { label: "3〜5%", min: 3, max: 5 },
  { label: "5%以上", min: 5, max: Infinity },
];

export function yieldDistribution(list: Yutai[]) {
  const rows = annualizedList(list);
  const ys = rows.map((y) => y.yieldPercent);
  return {
    n: rows.length,
    bands: bucketize(ys, YIELD_BANDS),
    median: median(ys),
    mean: mean(ys),
    q1: quantile(ys, 0.25),
    q3: quantile(ys, 0.75),
    max: ys.length ? Math.max(...ys) : null,
  };
}

// ── 必要投資額の価格帯 ─────────────────────────
export const INVEST_BANDS: Band[] = [
  { label: "10万円未満", min: 0, max: 100_000 },
  { label: "10〜30万円", min: 100_000, max: 300_000 },
  { label: "30〜50万円", min: 300_000, max: 500_000 },
  { label: "50〜100万円", min: 500_000, max: 1_000_000 },
  { label: "100〜300万円", min: 1_000_000, max: 3_000_000 },
  { label: "300万円以上", min: 3_000_000, max: Infinity },
];

export function investmentBands(list: Yutai[]) {
  const rows = annualizedList(list);
  return INVEST_BANDS.map((b) => {
    const inBand = rows.filter((y) => y.approxInvestment >= b.min && y.approxInvestment < b.max);
    return {
      label: b.label,
      count: inBand.length,
      share: rows.length ? inBand.length / rows.length : 0,
      medianYield: median(inBand.map((y) => y.yieldPercent)),
      medianValue: median(inBand.map((y) => y.annualValue)),
    };
  });
}

// ── 必要株数 ───────────────────────────────────
export const SHARE_BANDS: Band[] = [
  { label: "100株", min: 100, max: 101 },
  { label: "101〜200株", min: 101, max: 201 },
  { label: "201〜500株", min: 201, max: 501 },
  { label: "501〜1,000株", min: 501, max: 1001 },
  { label: "1,001株以上", min: 1001, max: Infinity },
];

export function minSharesDistribution(list: Yutai[]) {
  const rows = activeList(list);
  return { n: rows.length, bands: bucketize(rows.map((y) => y.minShares), SHARE_BANDS) };
}

// ── 権利確定月 ─────────────────────────────────
export function rightsMonthCounts(list: Yutai[]) {
  const rows = activeList(list);
  const counts = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, count: 0 }));
  for (const y of rows) for (const m of new Set(y.rightsMonths)) counts[m - 1].count += 1;
  return {
    n: rows.length,
    counts,
    // 3月・9月のどちらかを権利確定月に持つ銘柄(重複なし)
    march9: rows.filter((y) => y.rightsMonths.includes(3) || y.rightsMonths.includes(9)).length,
    onlyOneMonth: rows.filter((y) => new Set(y.rightsMonths).size === 1).length,
    twiceOrMore: rows.filter((y) => new Set(y.rightsMonths).size >= 2).length,
  };
}

// ── 優待が届く月(概算) ────────────────────────
/** 基準日の月 + receiptLagMonths(未指定は 3)ヶ月後を届く月の目安とする。月は 1〜12 に折り返す */
export function deliveryMonthCounts(list: Yutai[]) {
  const rows = activeList(list);
  const counts = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, count: 0 }));
  let customLag = 0;
  for (const y of rows) {
    const lag = y.receiptLagMonths ?? 3;
    if (y.receiptLagMonths !== undefined) customLag += 1;
    for (const m of new Set(y.rightsMonths)) counts[(m - 1 + lag) % 12].count += 1;
  }
  return { n: rows.length, counts, customLag };
}

// ── 継続保有条件 ───────────────────────────────
export function holdingStats(list: Yutai[]) {
  const rows = annualizedList(list);
  const withReq = rows.filter((y) => !!y.holdingRequirement);
  const without = rows.filter((y) => !y.holdingRequirement);
  const labels = new Map<string, number>();
  for (const y of withReq) {
    // 「6ヶ月以上」と「6ヵ月以上」のような表記ゆれは同じ条件として数える
    const label = y.holdingRequirement!.replace(/ヵ/g, "ヶ");
    labels.set(label, (labels.get(label) ?? 0) + 1);
  }
  const oneTime = activeList(list).filter((y) => (y.oneTimeBenefits?.length ?? 0) > 0).length;
  return {
    n: rows.length,
    withReq: withReq.length,
    without: without.length,
    labels: [...labels.entries()].sort((a, b) => b[1] - a[1]),
    medianYieldWith: median(withReq.map((y) => y.yieldPercent)),
    medianYieldWithout: median(without.map((y) => y.yieldPercent)),
    medianValueWith: median(withReq.map((y) => y.annualValue)),
    medianValueWithout: median(without.map((y) => y.annualValue)),
    oneTime,
    multiRecord: rows.filter((y) => (y.requiredConsecutiveRecords ?? 1) > 1).length,
  };
}

// ── 出費カテゴリ別 ─────────────────────────────
export function expenseCategoryRows(list: Yutai[]) {
  const active = activeList(list);
  return EXPENSE_CATEGORIES.map((cat: ExpenseCategory) => {
    const matched = active.filter((y) => yutaiMatchesExpense(y, cat));
    const annual = matched.filter(isAnnualizedYutai);
    return {
      category: cat,
      count: matched.length,
      annualCount: annual.length,
      medianValue: median(annual.map((y) => y.annualValue)),
      medianYield: median(annual.map((y) => y.yieldPercent)),
      medianInvestment: median(annual.map((y) => y.approxInvestment)),
      smallCount: annual.filter((y) => y.approxInvestment < 100_000).length,
    };
  });
}

/** 仮の月額支出(円)に対し、優待の年間価値の中央値が年間支出の何%に当たるか。支出額は試算用の仮定 */
export function coverageRatio(medianAnnualValue: number | null, monthlySpend: number): number | null {
  if (medianAnnualValue === null || monthlySpend <= 0) return null;
  return (medianAnnualValue / (monthlySpend * 12)) * 100;
}

// ── 優待の種類(説明文のキーワードによる概算分類) ─────
export type BenefitKind = { key: string; label: string; test: RegExp };

// 先に当てはまったものを1つ採用する(1銘柄=1分類)。説明文に語があるかだけで判定する概算。
export const BENEFIT_KINDS: BenefitKind[] = [
  { key: "giftcard", label: "QUOカード・ギフトカード・電子マネーなど", test: /QUO|クオ|JCB|VJA|Visa|電子マネー|ギフトカード|ギフト券|商品券|図書カード|PayPay|デジタルギフト/i },
  { key: "ticket", label: "自社の食事券・買物券・優待券", test: /食事(優待)?券|優待券|買物券|ご優待券|利用券|サービス券/ },
  { key: "discount", label: "割引(カード・割引券・株主優待カード)", test: /割引|値引|%OFF|％OFF|優待カード/ },
  { key: "point", label: "ポイント", test: /ポイント|pt/ },
  { key: "goods", label: "自社商品・食品・カタログ", test: /自社商品|詰合せ|詰め合わせ|カタログ|お米|商品|セット/ },
  { key: "ride", label: "乗車券・施設利用券・招待券", test: /乗車|乗船|搭乗|入園|入館|招待|宿泊/ },
];

/** 銘柄の優待の種類(BENEFIT_KINDS の先頭一致)。どれにも当たらなければ null */
export function benefitKindOf(y: Yutai): BenefitKind | null {
  return BENEFIT_KINDS.find((k) => k.test.test(y.description)) ?? null;
}

export function benefitKindCounts(list: Yutai[]) {
  const rows = activeList(list);
  const counts = new Map<string, number>(BENEFIT_KINDS.map((k) => [k.key, 0] as [string, number]));
  let other = 0;
  for (const y of rows) {
    const kind = BENEFIT_KINDS.find((k) => k.test.test(y.description));
    if (kind) counts.set(kind.key, (counts.get(kind.key) ?? 0) + 1);
    else other += 1;
  }
  return {
    n: rows.length,
    rows: [
      ...BENEFIT_KINDS.map((k) => ({ label: k.label, count: counts.get(k.key) ?? 0 })),
      { label: "上記以外", count: other },
    ],
  };
}

// ── 高利回り表示の優待の特徴 ───────────────────
export function highYieldTraits(list: Yutai[]) {
  const rows = annualizedList(list);
  const threshold = quantile(rows.map((y) => y.yieldPercent), 0.75) ?? 0;
  const top = rows.filter((y) => y.yieldPercent >= threshold);
  const rest = rows.filter((y) => y.yieldPercent < threshold);
  const share = (g: Yutai[], f: (y: Yutai) => boolean) => pct(g.filter(f).length, g.length);
  const traits: { label: string; f: (y: Yutai) => boolean }[] = [
    { label: "継続保有条件がある", f: (y) => !!y.holdingRequirement },
    { label: "年間価値が換算ルールによる試算", f: (y) => y.annualValueIsEstimate === true },
    { label: "必要株数が500株以上", f: (y) => y.minShares >= 500 },
    { label: "必要投資額が30万円未満", f: (y) => y.approxInvestment < 300_000 },
    { label: "企業IRで確認済み(✓ 検証済み)", f: (y) => y.sourceType === "ir" },
  ];
  return {
    n: rows.length,
    threshold,
    topCount: top.length,
    topMedianValue: median(top.map((y) => y.annualValue)),
    restMedianValue: median(rest.map((y) => y.annualValue)),
    topMedianInvestment: median(top.map((y) => y.approxInvestment)),
    restMedianInvestment: median(rest.map((y) => y.approxInvestment)),
    traits: traits.map((t) => ({ label: t.label, top: share(top, t.f), rest: share(rest, t.f) })),
  };
}

// ── 確認状況 ───────────────────────────────────
export function verificationStats(list: Yutai[], today: Date) {
  const rows = activeList(list);
  const age = (y: Yutai) => Math.floor((today.getTime() - new Date(y.lastVerified).getTime()) / 86_400_000);
  const ages = rows.map(age).filter((d) => Number.isFinite(d) && d >= 0);
  const AGE_BANDS: Band[] = [
    { label: "30日以内", min: 0, max: 31 },
    { label: "31〜60日", min: 31, max: 61 },
    { label: "61〜90日", min: 61, max: 91 },
    { label: "91日以上", min: 91, max: Infinity },
  ];
  return {
    n: rows.length,
    ir: rows.filter((y) => y.sourceType === "ir").length,
    broker: rows.filter((y) => y.sourceType === "broker").length,
    unrecorded: rows.filter((y) => !y.sourceType).length,
    withUrl: rows.filter((y) => !!y.sourceUrl).length,
    estimated: rows.filter((y) => isAnnualizedYutai(y) && y.annualValueIsEstimate).length,
    annualized: rows.filter(isAnnualizedYutai).length,
    ageBands: bucketize(ages, AGE_BANDS),
    medianAge: median(ages),
  };
}

// ── 廃止・変更 ─────────────────────────────────
export function abolishedStats(list: Yutai[]) {
  const rows = list.filter(isAbolishedYutai);
  const byYear = new Map<string, number>();
  for (const y of rows) {
    const yr = y.lastRecordDate?.slice(0, 4) ?? "不明";
    byYear.set(yr, (byYear.get(yr) ?? 0) + 1);
  }
  return {
    n: rows.length,
    delisted: rows.filter((y) => y.abolishedKind === "delisted").length,
    yutaiOnly: rows.filter((y) => y.abolishedKind !== "delisted").length,
    byYear: [...byYear.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    unknownDate: rows.filter((y) => !y.lastRecordDate).length,
  };
}
