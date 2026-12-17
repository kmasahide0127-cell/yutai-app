import { describe, expect, it } from "vitest";
import { applyExtra, budgetBandOf, DEFAULT_EXTRA, hasHoldingCondition, parseExtra, sortYutai } from "../stock-list-filters";
import type { Yutai } from "../yutai-data";

const y = (o: Partial<Yutai>) => ({ code: "1", annualValue: 1000, approxInvestment: 100000, minShares: 100, rightsMonths: [3], description: "", ...o }) as Yutai;

describe("stock-list-filters", () => {
  it("予算帯の境界", () => {
    expect(budgetBandOf(50_000)).toBe("5");
    expect(budgetBandOf(50_001)).toBe("10");
    expect(budgetBandOf(1_000_001)).toBe("over");
  });
  it("不正な値は無視する", () => {
    expect(parseExtra({ budget: "x", sort: "zzz" }, [])).toEqual(DEFAULT_EXTRA);
  });
  it("継続保有条件", () => {
    expect(hasHoldingCondition(y({ holdingRequirement: "1年以上" }))).toBe(true);
    expect(hasHoldingCondition(y({}))).toBe(false);
  });
  it("絞り込みと並べ替え", () => {
    const a = y({ code: "2", approxInvestment: 40_000, minShares: 1000 });
    const b = y({ code: "1", approxInvestment: 900_000 });
    expect(applyExtra([a, b], { ...DEFAULT_EXTRA, budget: "5" })).toEqual([a]);
    expect(applyExtra([a, b], { ...DEFAULT_EXTRA, shares: "1000" })).toEqual([a]);
    expect(sortYutai([a, b], "code").map((x) => x.code)).toEqual(["1", "2"]);
    expect(sortYutai([b, a], "invest")[0]).toBe(a);
  });
});
