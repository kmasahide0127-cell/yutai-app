// 「運営者の実践」ページ(/practice)の中身。
//
// 運営者本人の事実(保有の考え方・実際の組み方・削減額など)は推測で書かず、運営者が記入する。
// 未記入の項目(null / 空配列)はページ上で「【要記入: …】」のプレースホルダとして表示される。
// すべて記入し終えたら PRACTICE_PUBLISHED を true にすると、noindex が外れ sitemap・ガイド一覧に載る。
//
// 文体の制約(CLAUDE.md「法的境界」): 銘柄の推奨ではなく、運営者の家計での実例紹介として書く。
// 「買うべき」「おすすめ」「確実」などの表現は使わない。

import { YUTAI_LIST, isAnnualizedYutai, type Yutai } from "@/lib/yutai-data";

export const PRACTICE_PUBLISHED = false;

export type PracticeHolding = {
  /** 銘柄コード。掲載データ(yutai-data.ts)にある銘柄のみ */
  code: string;
  /** 保有している株数 */
  shares: number;
  /** その銘柄の優待を家計のどこで使っているか(運営者の言葉で) */
  usage: string | null;
};

export type PracticeContent = {
  /** 記事の最終更新日(YYYY-MM-DD) */
  updated: string | null;
  /** 家族構成・優待を始めた時期など、前提となる状況 */
  background: string | null;
  /** 保有の考え方(何を基準に銘柄を選び、何を避けているか) */
  approach: string | null;
  /** 実際の組み方(権利確定月の並べ方・予算の配分など) */
  arrangement: string | null;
  /** 保有銘柄(下の表と12ヶ月のカレンダーは、ここから掲載データで組み立てる) */
  holdings: PracticeHolding[];
  /** 年間でどれくらい出費を減らせたか(運営者の家計簿などの実績) */
  savings: string | null;
  /** うまくいかなかったこと・やめたこと */
  lessons: string | null;
};

export const PRACTICE: PracticeContent = {
  updated: null,
  background: null,
  approach: null,
  arrangement: null,
  holdings: [],
  savings: null,
  lessons: null,
};

export type PracticeHoldingRow = PracticeHolding & { yutai: Yutai };

/** 記入された保有銘柄を掲載データと突き合わせる。掲載データにないコードは表示しない(誤記に気づけるよう unknown で返す) */
export function resolvePracticeHoldings(holdings: PracticeHolding[], yutaiList: Yutai[] = YUTAI_LIST) {
  const rows: PracticeHoldingRow[] = [];
  const unknown: string[] = [];
  for (const h of holdings) {
    const yutai = yutaiList.find((y) => y.code === h.code);
    if (yutai) rows.push({ ...h, yutai });
    else unknown.push(h.code);
  }
  return { rows, unknown };
}

/**
 * 掲載データ上の年間優待価値の合計(最低株数での値)。
 * 保有株数が最低株数を超えていても上位区分の値は掲載データにないため、最低株数の値だけを数える。
 * 実際の削減額(PRACTICE.savings)とは別物として表示する。
 */
export function listedAnnualValueTotal(rows: PracticeHoldingRow[]): { total: number; includesEstimate: boolean } {
  const counted = rows.filter((r) => isAnnualizedYutai(r.yutai) && r.shares >= r.yutai.minShares);
  return {
    total: counted.reduce((s, r) => s + r.yutai.annualValue, 0),
    includesEstimate: counted.some((r) => r.yutai.annualValueIsEstimate === true),
  };
}

/** 未記入の項目が残っているか */
export function hasUnfilled(content: PracticeContent): boolean {
  return (
    [content.updated, content.background, content.approach, content.arrangement, content.savings, content.lessons].some(
      (v) => v === null || v.trim() === "",
    ) ||
    content.holdings.length === 0 ||
    content.holdings.some((h) => h.usage === null)
  );
}
