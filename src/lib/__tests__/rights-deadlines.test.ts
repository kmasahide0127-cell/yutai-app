import { describe, expect, it } from "vitest";
import { rightsLastTradingDay } from "@/lib/product-search";
import { listUpcomingRightsDeadlines } from "@/lib/rights-deadlines";
import { getRecentYutaiEvents, type ChangelogEntry } from "@/lib/changelog-data";

function ymd(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

describe("rightsLastTradingDay", () => {
  it("月末営業日から2営業日前(土日を除く)", () => {
    // 2026-11-30 は月曜 → 2営業日前は 11/26(木)
    expect(ymd(rightsLastTradingDay(2026, 11))).toBe("2026-11-26");
    // 2026-05-31 は日曜 → 月末営業日 5/29(金) → 5/27(水)
    expect(ymd(rightsLastTradingDay(2026, 5))).toBe("2026-5-27");
  });

  it("12月は年末の休場日(12/31)を除く", () => {
    // 2026-12-31 は木曜だが休場 → 月末営業日 12/30(水) → 12/28(月)
    expect(ymd(rightsLastTradingDay(2026, 12))).toBe("2026-12-28");
    // 2025-12-31 は水曜(休場) → 12/30(火) → 12/26(金)
    expect(ymd(rightsLastTradingDay(2025, 12))).toBe("2025-12-26");
  });
});

describe("listUpcomingRightsDeadlines", () => {
  const src = (code: string, rightsMonths: number[], hasHoldingRequirement = false) => ({
    code,
    name: code,
    rightsMonths,
    hasHoldingRequirement,
  });
  const list = [src("2000", [12]), src("1000", [12, 6], true), src("3000", [1]), src("4000", [11])];

  it("今月と来月の基準日の銘柄を、銘柄コード順に返す", () => {
    const groups = listUpcomingRightsDeadlines(new Date(2026, 11, 1), list);
    expect(groups.map((g) => `${g.year}-${g.month}`)).toEqual(["2026-12", "2027-1"]);
    expect(groups[0].items.map((i) => i.code)).toEqual(["1000", "2000"]);
    expect(ymd(groups[0].lastTradingDay)).toBe("2026-12-28");
    expect(groups[0].items[0].hasHoldingRequirement).toBe(true);
    expect(groups[0].items[1].hasHoldingRequirement).toBe(false);
    expect(groups[1].items.map((i) => i.code)).toEqual(["3000"]);
  });

  it("今月の権利付最終日を過ぎていれば今月分は空にする(当日は含める)", () => {
    // 2026年11月の権利付最終日は 11/26
    expect(listUpcomingRightsDeadlines(new Date(2026, 10, 26, 15), list)[0].items.map((i) => i.code)).toEqual(["4000"]);
    const after = listUpcomingRightsDeadlines(new Date(2026, 10, 27), list);
    expect(after[0].items).toEqual([]);
    expect(after[1].items.map((i) => i.code)).toEqual(["1000", "2000"]);
  });
});

describe("getRecentYutaiEvents", () => {
  const e = (date: string, kind: ChangelogEntry["kind"], code: string): ChangelogEntry => ({
    date,
    kind,
    code,
    name: code,
    detail: "",
    hasPage: true,
  });

  it("新設・変更・廃止・上場廃止だけを新しい順に返し、同日内は記載順を保つ", () => {
    const entries = [
      e("2026-10-01", "廃止", "A"),
      e("2026-11-01", "修正", "B"),
      e("2026-11-01", "変更", "C"),
      e("2026-11-01", "新設", "D"),
      e("2026-09-01", "上場廃止", "E"),
      e("2026-11-02", "掲載停止", "F"),
      e("2026-11-02", "追加", "G"),
    ];
    expect(getRecentYutaiEvents(3, entries).map((x) => x.code)).toEqual(["C", "D", "A"]);
    expect(getRecentYutaiEvents(10, entries).map((x) => x.code)).toEqual(["C", "D", "A", "E"]);
  });
});
