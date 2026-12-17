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
