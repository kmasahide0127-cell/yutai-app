import { describe, expect, it } from "vitest";
import { makeYutai } from "./fixtures";
import { hasUnfilled, listedAnnualValueTotal, resolvePracticeHoldings } from "@/lib/practice";

const list = [
  makeYutai({ code: "A1", annualValue: 4000, minShares: 100 }),
  makeYutai({ code: "A2", annualValue: 1000, minShares: 100, annualValueIsEstimate: true }),
];

describe("practice", () => {
  it("掲載データにないコードは表に出さず unknown で返す", () => {
    const { rows, unknown } = resolvePracticeHoldings(
      [
        { code: "A1", shares: 100, usage: "外食" },
        { code: "ZZ", shares: 100, usage: null },
      ],
      list,
    );
    expect(rows.map((r) => r.code)).toEqual(["A1"]);
    expect(unknown).toEqual(["ZZ"]);
  });

  it("年間優待価値の合計は最低株数に届いている銘柄だけを数え、試算を含むかを返す", () => {
    const { rows } = resolvePracticeHoldings(
      [
        { code: "A1", shares: 100, usage: "外食" },
        { code: "A2", shares: 50, usage: "日用品" },
      ],
      list,
    );
    expect(listedAnnualValueTotal(rows)).toEqual({ total: 4000, includesEstimate: false });
  });

  it("文章・保有銘柄・使い道のどれかが未記入なら未記入と判定する", () => {
    const filled = {
      updated: "2026-12-01",
      background: "a",
      approach: "b",
      arrangement: "c",
      holdings: [{ code: "A1", shares: 100, usage: "外食" }],
      savings: "d",
      lessons: "e",
    };
    expect(hasUnfilled(filled)).toBe(false);
    expect(hasUnfilled({ ...filled, savings: " " })).toBe(true);
    expect(hasUnfilled({ ...filled, holdings: [] })).toBe(true);
    expect(hasUnfilled({ ...filled, holdings: [{ code: "A1", shares: 100, usage: null }] })).toBe(true);
  });
});
