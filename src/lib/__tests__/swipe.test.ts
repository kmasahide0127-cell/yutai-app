import { describe, expect, it } from "vitest";
import {
  annualYield,
  applySkipReason,
  buildDeck,
  conditionsFromOnboarding,
  eligible,
  matchInfo,
  relaxations,
  shopOptions,
  spreadCategories,
  startSession,
  swipe,
  undo,
  DEFAULT_CONDITIONS,
  type SwipeConditions,
} from "@/lib/swipe";
import { YUTAI_LIST } from "@/lib/yutai-data";
import type { Yutai } from "@/lib/yutai-types";

const y = (code: string, over: Partial<Yutai> = {}): Yutai => ({
  id: code, code, name: code, brands: [], categories: [code], lifestyleTags: [], minShares: 100,
  approxInvestment: 100_000, annualValue: 2_000, yieldPercent: 2, description: "d", rightsMonths: [3],
  dataQuality: "verified", lastVerified: "2026-01-01", ...over,
});
const cond = (over: Partial<SwipeConditions> = {}): SwipeConditions => ({ ...DEFAULT_CONDITIONS, ...over });
const codes = (l: Yutai[]) => l.map((s) => s.code);

const unavailable = y("1001", { annualValue: 0, yieldPercent: 0, annualValueUnavailable: true });
const holding = y("1002", { annualValue: 5_000, holdingRequirement: "1年以上" });
const normal = y("1003");

describe("対象の絞り込み", () => {
  it("算出不可は利回りの下限が指定なしのときだけ", () => {
    expect(codes(eligible([unavailable, normal], cond()))).toEqual(["1003"]);
    expect(codes(eligible([unavailable, normal], cond({ minYield: 0 })))).toEqual(["1001", "1003"]);
  });
  it("継続保有が条件の優待は年換算せず、下限指定時は切り替えで表示", () => {
    expect(annualYield(holding)).toBeNull();
    expect(eligible([holding], cond())).toEqual([]);
    expect(codes(eligible([holding], cond({ includeHolding: true })))).toEqual(["1002"]);
  });
  it("予算・仕分け済み・廃止を除く", () => {
    const list = [normal, y("1004", { approxInvestment: 600_000, annualValue: 20_000 }), y("1005", { status: "abolished" })];
    expect(codes(eligible(list, cond({ maxInvestment: 500_000 })))).toEqual(["1003"]);
    expect(eligible(list, cond({ maxInvestment: 500_000 }), new Set(["1003"]))).toEqual([]);
  });
  it("0件のとき、ゆるめた場合の件数を示す", () => {
    const r = relaxations([y("1004", { annualValue: 500 })], cond({ minYield: 1 }));
    expect(r).toEqual([{ label: "利回りの下限を「指定なし」にする", patch: { minYield: 0 }, count: 1 }]);
  });
});

describe("並び順", () => {
  it("ブランド → 体験 → 出費カテゴリ → 利回り。年換算しないものは最後", () => {
    const list = [
      y("2001", { annualValue: 9_000 }),
      y("2002", { categories: ["外食"] }),
      y("2003", { experienceTags: ["restaurant"] }),
      y("2004", { brands: ["ガスト"] }),
      unavailable,
    ];
    const c = cond({ minYield: 0, shops: ["ガスト"], experiences: ["restaurant"], expenses: ["外食・カフェ"] });
    expect(codes(buildDeck(list, c))).toEqual(["2004", "2003", "2002", "2001", "1001"]);
    expect(matchInfo(list[3], c).reasons).toEqual(["選んだ店「ガスト」に一致"]);
  });
  it("同じカテゴリは3枚以上続けない", () => {
    const a = (c: string) => y(c, { categories: ["外食"] });
    const out = spreadCategories([a("1"), a("2"), a("3"), y("4")]);
    expect(codes(out)).toEqual(["1", "2", "4", "3"]);
  });
  it("掲載データでは20枚まで・店の候補は該当ありだけ", () => {
    expect(buildDeck(YUTAI_LIST, cond({ minYield: 0 })).length).toBe(20);
    expect(shopOptions([y("1", { brands: ["ガスト"] })])).toEqual(["ガスト"]);
  });
  it("診断の回答を初期値にする", () => {
    const c = conditionsFromOnboarding({ brands: [], expenseCategories: ["通信費"], maxInvestment: 400_000 });
    expect(c).toMatchObject({ maxInvestment: 300_000, expenses: ["通信費"], minYield: 1 });
  });
});

describe("仕分け・見送り理由・1枚戻す", () => {
  const first = y("3001", { brands: ["A"], approxInvestment: 200_000, annualValue: 4_000 });
  const queue = [
    first,
    y("3002", { brands: ["A"], approxInvestment: 100_000, annualValue: 5_000 }),
    y("3003", { approxInvestment: 200_000, annualValue: 2_000 }),
    y("3004", { approxInvestment: 100_000, annualValue: 3_000 }),
    unavailable,
  ];
  const skipped = swipe(startSession(queue), "skip");

  it("使わない: 同じブランドを後ろへ", () => {
    expect(codes(applySkipReason(skipped, "unused").queue)).toEqual(["3003", "3004", "1001", "3002"]);
  });
  it("金額が高い: 同額以上を外す", () => {
    expect(codes(applySkipReason(skipped, "expensive").queue)).toEqual(["3002", "3004", "1001"]);
  });
  it("利回りが低い: 同じか低いものを外し、算出不可は残す", () => {
    expect(codes(applySkipReason(skipped, "low-yield").queue)).toEqual(["3002", "3004", "1001"]);
    const s = swipe(startSession([unavailable, normal]), "skip");
    expect(applySkipReason(s, "low-yield")).toBe(s);
  });
  it("1枚戻すと、理由で外したカードも戻る", () => {
    expect(codes(undo(applySkipReason(skipped, "expensive")).queue)).toEqual(codes(queue));
    const liked = swipe(startSession(queue), "like");
    expect(codes(liked.liked)).toEqual(["3001"]);
    expect(undo(liked).liked).toEqual([]);
  });
});
