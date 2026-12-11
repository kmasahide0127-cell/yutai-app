import { describe, expect, it } from "vitest";
import {
  median, quantile, bucketize, coverageRatio, yieldDistribution, rightsMonthCounts,
  deliveryMonthCounts, holdingStats, abolishedStats, benefitKindCounts, highYieldTraits,
} from "@/lib/article-stats";
import { makeYutai } from "./fixtures";

describe("基本統計", () => {
  it("中央値は奇数・偶数・空を扱う", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
  });
  it("四分位は線形補間", () => {
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2);
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
  });
  it("bucketize は下限以上・上限未満で数える", () => {
    const r = bucketize([0.5, 1, 1.5], [
      { label: "a", min: 0, max: 1 },
      { label: "b", min: 1, max: Infinity },
    ]);
    expect(r.map((x) => x.count)).toEqual([1, 2]);
    expect(r[1].share).toBeCloseTo(2 / 3);
  });
  it("coverageRatio = 年間価値 ÷ (月額×12) × 100", () => {
    expect(coverageRatio(12000, 10000)).toBeCloseTo(10);
    expect(coverageRatio(null, 10000)).toBeNull();
  });
});

const rows = [
  makeYutai({ code: "1", annualValue: 1000, yieldPercent: 1, rightsMonths: [3, 9], holdingRequirement: "1年以上" }),
  makeYutai({ code: "2", annualValue: 3000, yieldPercent: 3, rightsMonths: [3], receiptLagMonths: 11, description: "QUOカード1,000円分" }),
  makeYutai({ code: "3", annualValue: 0, yieldPercent: 0, status: "abolished", abolishedKind: "delisted" }),
  makeYutai({ code: "4", annualValue: 2000, yieldPercent: 2, rightsMonths: [12], annualValueIsEstimate: true, description: "割引券" }),
];

describe("記事用の集計", () => {
  it("利回り分布は年間価値のある銘柄だけを数える", () => {
    expect(yieldDistribution(rows).n).toBe(3);
    expect(yieldDistribution(rows).median).toBe(2);
  });
  it("権利確定月は年2回を各月に数え、銘柄数とは別に集計する", () => {
    const r = rightsMonthCounts(rows);
    expect(r.counts[2].count).toBe(2); // 3月
    expect(r.counts[8].count).toBe(1); // 9月
    expect(r.march9).toBe(2);
    expect(r.twiceOrMore).toBe(1);
  });
  it("届く月は権利確定月+到着月数で12か月折り返す", () => {
    const d = deliveryMonthCounts(rows);
    expect(d.counts[5].count).toBe(1); // 3月+3=6月(銘柄1)
    expect(d.counts[1].count).toBe(1); // 3月+11=翌2月(銘柄2)
    expect(d.counts[2].count).toBe(1); // 12月+3=翌3月(銘柄4)
    expect(d.customLag).toBe(1);
  });
  it("継続保有条件の有無で分ける", () => {
    const h = holdingStats(rows);
    expect(h.withReq).toBe(1);
    expect(h.without).toBe(2);
  });
  it("廃止銘柄は種類と年で数える", () => {
    const a = abolishedStats(rows);
    expect(a.n).toBe(1);
    expect(a.delisted).toBe(1);
    expect(a.unknownDate).toBe(1);
  });
  it("優待の種類は先に当てはまった1種類にだけ数える", () => {
    const b = benefitKindCounts(rows);
    expect(b.rows[0].count).toBe(1); // QUO
    expect(b.rows.reduce((s, r) => s + r.count, 0)).toBe(b.n);
  });
  it("高利回りの特徴の割合は各群の銘柄数に対する%", () => {
    const t = highYieldTraits(rows);
    expect(t.n).toBe(3);
    for (const x of t.traits) {
      expect(x.top).toBeGreaterThanOrEqual(0);
      expect(x.top).toBeLessThanOrEqual(100);
    }
  });
});
