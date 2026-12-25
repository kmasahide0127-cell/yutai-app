import { describe, expect, it } from "vitest";
import { rightsLastTradingDayFor, isBusinessDay } from "../trading-calendar";
import { rightsLastTradingDay } from "../product-search";

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const cum = (y: number, m: number, d: number) => iso(rightsLastTradingDayFor(new Date(y, m - 1, d)));

describe("権利付最終日(T+2、東証休業日考慮)", () => {
  it("基準日が営業日: 2027-03-31(水) → 2027-03-29(月)", () => {
    expect(cum(2027, 3, 31)).toBe("2027-03-29");
  });
  it("基準日が大納会後の休業日: 2026-12-31(木) → 2026-12-28(月)。12/29 買いは受渡が年明けで間に合わない", () => {
    expect(cum(2026, 12, 31)).toBe("2026-12-28");
  });
  it("基準日が日曜: 2027-02-28 → 最終営業日 2/26(金) の2営業日前 = 2027-02-24(水)", () => {
    expect(cum(2027, 2, 28)).toBe("2027-02-24");
  });
  it("祝日(春分の日の振替)をまたぐ: 2027-03-22 は休業日", () => {
    expect(isBusinessDay(new Date(2027, 2, 22))).toBe(false);
  });
  it("rightsLastTradingDay(年, 月) は月末を基準日として計算する", () => {
    expect(iso(rightsLastTradingDay(2026, 12))).toBe("2026-12-28");
  });
});

describe("公表された権利付最終日との一致", () => {
  // 出典(2026-12-24 確認): 松井証券の株主優待特集・PayPay証券・AEON の株主優待ページ等の公開情報
  const cases: Array<[string, [number, number], string]> = [
    ["2025-11", [2025, 11], "2025-11-26"],
    ["2025-12", [2025, 12], "2025-12-26"],
    ["2026-02", [2026, 2], "2026-02-25"],
    ["2026-03", [2026, 3], "2026-03-27"],
    ["2026-12", [2026, 12], "2026-12-28"],
    ["2027-02", [2027, 2], "2027-02-24"],
  ];
  it.each(cases)("%s 月末基準", (_label, [year, month], expected) => {
    const d = rightsLastTradingDayFor(new Date(year, month, 0));
    const actual = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    expect(actual).toBe(expected);
  });
});
