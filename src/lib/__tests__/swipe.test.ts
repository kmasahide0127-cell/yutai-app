import { describe, expect, it } from "vitest";
import {
  annualYield,
  applySkipReason,
  buildDeck,
  conditionsFromOnboarding,
  eligible,
  exclusionReasons,
  holdClass,
  matchInfo,
  scenesOf,
  shopExclusions,
  yieldDisplay,
  relaxations,
  shopOptions,
  SCENES,
  spreadCategories,
  startSession,
  swipe,
  undo,
  DEFAULT_CONDITIONS,
  type SwipeConditions,
} from "@/lib/swipe";
import { SWIPE_CARDS } from "@/lib/swipe-cards";
import { YUTAI_LIST, hasActiveYutai } from "@/lib/yutai-data";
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
  it("継続保有が条件の優待は、下限指定時は切り替えで表示し、保有後の利回りで比べる", () => {
    expect(eligible([holding], cond())).toEqual([]);
    expect(codes(eligible([holding], cond({ includeHolding: true })))).toEqual(["1002"]);
    expect(eligible([holding], cond({ includeHolding: true, minYield: 3, maxInvestment: 50_000 }))).toEqual([]);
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
  it("店 → 場面の順。年換算しないものは最後", () => {
    const list = [
      y("2001", { annualValue: 9_000 }),
      y("7550", { brands: ["すき家"], categories: ["a"] }),
      y("9861", { categories: ["b"] }),
      unavailable,
    ];
    const c = cond({ minYield: 0, shops: ["すき家"], scenes: ["E"] });
    expect(codes(buildDeck(list, c))).toEqual(["7550", "9861", "2001", "1001"]);
    expect(matchInfo(list[1], c).reasons).toEqual(["選んだ「すき家」「外食」に一致"]);
  });
  it("同じ一致の強さでは、利用額による参考値を後ろにする", () => {
    const rate = y("8233", { annualValue: 9_000 });
    expect(codes(buildDeck([rate, normal], cond()))).toEqual(["1003", "8233"]);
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
    expect(c).toMatchObject({ maxInvestment: 300_000, scenes: ["C"], minYield: 1, includeDiscount: true });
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

const real = (code: string) => YUTAI_LIST.find((s) => s.code === code)!;

describe("掲載データの分類", () => {
  it.each(["8136", "2157", "3086", "3099"])("%s はスーパー・食料品に一致しない", (code) => {
    expect(scenesOf(real(code)).map((s) => s.label)).not.toContain("スーパー・食料品");
  });
  it("全実施銘柄にカードがあり、見出しは30字以内、場面は各5銘柄以上", () => {
    const active = YUTAI_LIST.filter((s) => hasActiveYutai(s));
    expect(active.filter((s) => !SWIPE_CARDS[s.code])).toEqual([]);
    expect(Object.values(SWIPE_CARDS).filter(([, , h]) => [...h].length > 30)).toEqual([]);
    for (const scene of SCENES) expect(active.filter((s) => SWIPE_CARDS[s.code][1].includes(scene.key)).length).toBeGreaterThanOrEqual(5);
  });
  it("終了予定は対象外", () => {
    for (const code of ["3608", "8331", "1333"]) expect(exclusionReasons(real(code), cond({ minYield: 0 }))).toEqual(["優待が終了予定である"]);
    // 7522 ワタミはTOB成立に伴い廃止が確定したため「実施していない」扱い
    expect(exclusionReasons(real("7522"), cond({ minYield: 0 }))).toEqual(["現在は優待を実施していない"]);
  });
  it("割引券・割引カードの切り替え", () => {
    expect(exclusionReasons(real("8233"), cond({ minYield: 0, includeDiscount: false }))).toEqual(["割引券・割引カードを表示しない設定である"]);
  });
  it("継続保有の3分類", () => {
    expect(holdClass(real("9432"))).toBe("once");
    expect(annualYield(real("9432"))).toBeNull();
    expect(holdClass(real("9433"))).toBe("annual");
    expect(yieldDisplay(real("9433")).notes).toContain("1年以上の保有後");
    // 短期でも受け取れて長期で増える: 短期分だけで計算し、継続保有扱いにしない
    expect(holdClass(real("3048"))).toBeNull();
    expect(real("3048").annualValue).toBe(3000);
  });
  it("期間限定の優待は年換算しない", () => {
    expect(yieldDisplay(real("4755")).value).toBe("年換算しません");
  });
  it("選んだ店が外れた理由", () => {
    const rows = shopExclusions(YUTAI_LIST, cond({ shops: ["すき家"], maxInvestment: 300_000 }));
    expect(rows[0]).toMatchObject({ shop: "すき家", code: "7550" });
    expect(rows[0].reasons).toContain("予算を超える");
  });
});
