import { describe, expect, it } from "vitest";
import { formatYieldPercent } from "../yield-display";

describe("formatYieldPercent", () => {
  it("0.05%未満は丸めて 0% にせず下限表記にする(JR東海 9022 相当)", () => {
    expect(formatYieldPercent({ yieldPercent: 0, annualValue: 1000, approxInvestment: 2147000 })).toBe("0.05%未満");
  });
  it("0.05〜0.1%は小数第2位まで表示する", () => {
    expect(formatYieldPercent({ yieldPercent: 0.1, annualValue: 700, approxInvestment: 1000000 })).toBe("0.07%");
  });
  it("通常は保存値をそのまま表示する", () => {
    expect(formatYieldPercent({ yieldPercent: 3.2, annualValue: 3200, approxInvestment: 100000 })).toBe("3.2%");
  });
});
