// /swipe のカードの選び方(純粋関数)。データ本体は引数で受け取る。
import { EXPERIENCE_TAGS, type ExperienceTag } from "@/lib/experience-data";
import { yutaiMatchesExpense, type ExpenseCategory } from "@/lib/matching";
import { BRANDS, BRAND_RETAILER_LINKS } from "@/lib/brand-data";
import { BUDGET_BANDS } from "@/lib/budget-bands";
import { hasHoldingCondition } from "@/lib/stock-list-filters";
import { hasActiveYutai, isAbolishedYutai } from "@/lib/yutai-helpers";
import type { Yutai } from "@/lib/yutai-types";

export const DECK_SIZE = 20;

/** 予算の上限(「100万円超」は指定なしと同じなので除く) */
export const SWIPE_BUDGETS = BUDGET_BANDS.filter((b) => b.key !== "over").map((b) => ({ max: b.max as number, label: b.label }));
export const YIELD_FLOORS = [0, 1, 2, 3] as const;

export type SwipeConditions = {
  shops: string[];
  experiences: ExperienceTag[];
  expenses: ExpenseCategory[];
  maxInvestment: number | null;
  /** 優待利回りの下限(%)。0 は指定なし */
  minYield: number;
  includeHolding: boolean;
};

export const DEFAULT_CONDITIONS: SwipeConditions = { shops: [], experiences: [], expenses: [], maxInvestment: null, minYield: 1, includeHolding: false };

/** 保存済みの診断回答を初期値にする。予算は回答の金額を超えない最大の区分に寄せる */
export function conditionsFromOnboarding(a: { brands: string[]; expenseCategories: string[]; maxInvestment: number | null }): SwipeConditions {
  const max = a.maxInvestment;
  const largest = SWIPE_BUDGETS[SWIPE_BUDGETS.length - 1].max;
  const budget =
    max === null || max > largest ? null : ([...SWIPE_BUDGETS].reverse().find((b) => b.max <= max) ?? SWIPE_BUDGETS[0]).max;
  return { ...DEFAULT_CONDITIONS, shops: a.brands, expenses: a.expenseCategories as ExpenseCategory[], maxInvestment: budget };
}

/**
 * 年換算の利回り(%) = 年間優待価値 ÷ 必要投資額 × 100。
 * 継続保有が条件の優待・算出不可・毎年ではない優待は年換算せず null を返す。
 */
export function annualYield(y: Yutai): number | null {
  if (y.annualValueUnavailable || hasHoldingCondition(y) || y.annualValue <= 0 || y.approxInvestment <= 0) return null;
  return (y.annualValue / y.approxInvestment) * 100;
}

/** 店・ブランドの一致。掲載データのブランド名か、ブランド辞書(メーカー・取扱店)で判定する */
export function matchesShop(y: Yutai, shop: string): boolean {
  if (y.brands.includes(shop)) return true;
  const brand = BRANDS.find((b) => b.brandName === shop);
  if (!brand) return false;
  return brand.ticker === y.code || BRAND_RETAILER_LINKS.some((l) => l.brandId === brand.id && l.retailerCode === y.code);
}

// よく行く店の候補。表記は掲載データのブランド名に合わせる(該当がなければ画面に出さない)
const POPULAR_SHOPS = [
  "ガスト", "マクドナルド", "吉野家", "松屋", "すき家", "餃子の王将", "スシロー", "はま寿司", "くら寿司", "かっぱ寿司",
  "コメダ珈琲店", "ドトールコーヒー", "ミスタードーナツ", "モスバーガー", "丸源ラーメン", "焼肉きんぐ", "リンガーハット",
  "イオン", "ミニストップ", "ドン・キホーテ", "マツモトキヨシ", "ビックカメラ", "エディオン", "ニトリ", "無印良品",
  "洋服の青山", "TOHOシネマズ", "カラオケまねきねこ", "ANA", "JAL", "楽天市場", "au", "ソフトバンク",
];

export function shopOptions(list: Yutai[]): string[] {
  return POPULAR_SHOPS.filter((s) => list.some((y) => hasActiveYutai(y) && matchesShop(y, s)));
}

/** 検索欄の候補(掲載データとブランド辞書の名前のうち、該当銘柄があるもの) */
export function allShopNames(list: Yutai[]): string[] {
  const active = list.filter(hasActiveYutai);
  const names = new Set([...active.flatMap((y) => y.brands), ...BRANDS.map((b) => b.brandName)]);
  return [...names].filter((n) => active.some((y) => matchesShop(y, n))).sort((a, b) => a.localeCompare(b, "ja"));
}

export function experienceOptions(list: Yutai[]) {
  return EXPERIENCE_TAGS.filter((t) => list.some((y) => hasActiveYutai(y) && y.experienceTags?.includes(t.tag)));
}

export function expenseOptions(list: Yutai[], all: ExpenseCategory[]): ExpenseCategory[] {
  return all.filter((e) => list.some((y) => hasActiveYutai(y) && yutaiMatchesExpense(y, e)));
}

/** 予算・利回りの下限・仕分け済みで除外した後の対象 */
export function eligible(list: Yutai[], c: SwipeConditions, seen: ReadonlySet<string> = new Set()): Yutai[] {
  return list.filter((y) => {
    if (!hasActiveYutai(y) || isAbolishedYutai(y) || seen.has(y.code)) return false;
    if (c.maxInvestment !== null && y.approxInvestment > c.maxInvestment) return false;
    if (c.minYield <= 0) return true;
    // 継続保有が条件の優待は年換算しないため下限と比べない。切り替えで表示する
    if (hasHoldingCondition(y)) return c.includeHolding;
    const v = annualYield(y);
    return v !== null && v >= c.minYield;
  });
}

export function matchInfo(y: Yutai, c: SwipeConditions): { tier: number; reasons: string[] } {
  const shops = c.shops.filter((s) => matchesShop(y, s));
  const experiences = EXPERIENCE_TAGS.filter((t) => c.experiences.includes(t.tag) && y.experienceTags?.includes(t.tag));
  const expenses = c.expenses.filter((e) => yutaiMatchesExpense(y, e));
  const reasons = [
    ...shops.map((s) => `選んだ店「${s}」に一致`),
    ...experiences.map((t) => `選んだ「${t.label}」に一致`),
    ...expenses.map((e) => `選んだ「${e}」に一致`),
  ];
  const tier = shops.length ? 0 : experiences.length ? 1 : expenses.length ? 2 : 3;
  if (reasons.length === 0) {
    const budget = SWIPE_BUDGETS.find((b) => b.max === c.maxInvestment);
    if (budget) reasons.push(`予算の上限(${budget.label})以内`);
    const v = annualYield(y);
    if (c.minYield > 0 && v !== null && v >= c.minYield) reasons.push(`利回り${c.minYield}%以上`);
  }
  return { tier, reasons };
}

const categoryOf = (y: Yutai) => y.categories[0] ?? "";

/** 同じ(先頭の)カテゴリが3枚以上続かないように並べ直す。他のカテゴリが残っていなければそのまま続ける */
export function spreadCategories(list: Yutai[], previous: Yutai[] = []): Yutai[] {
  const rest = [...list];
  const out = previous.slice(-2);
  const skip = out.length;
  while (rest.length) {
    const [a, b] = out.slice(-2);
    const blocked = a && b && categoryOf(a) === categoryOf(b) ? categoryOf(a) : null;
    const i = blocked === null ? 0 : Math.max(rest.findIndex((y) => categoryOf(y) !== blocked), 0);
    out.push(...rest.splice(i, 1));
  }
  return out.slice(skip);
}

/** ブランド一致 → 体験タグ一致 → 出費カテゴリ一致の順。同順位は利回りの高い順(年換算しないものは最後) */
export function buildDeck(list: Yutai[], c: SwipeConditions, seen: ReadonlySet<string> = new Set()): Yutai[] {
  const sorted = eligible(list, c, seen)
    .map((y) => ({ y, tier: matchInfo(y, c).tier, v: annualYield(y) ?? -1 }))
    .sort((a, b) => a.tier - b.tier || b.v - a.v || a.y.code.localeCompare(b.y.code))
    .map((x) => x.y);
  return spreadCategories(sorted).slice(0, DECK_SIZE);
}

/** 0件のとき: 条件を1つだけゆるめた場合の件数(0件のままの案は出さない) */
export function relaxations(list: Yutai[], c: SwipeConditions, seen: ReadonlySet<string> = new Set()) {
  const options: { label: string; patch: Partial<SwipeConditions> }[] = [];
  if (c.minYield > 0) {
    for (const f of [...YIELD_FLOORS].reverse()) {
      if (f < c.minYield) options.push({ label: f === 0 ? "利回りの下限を「指定なし」にする" : `利回りの下限を${f}%にする`, patch: { minYield: f } });
    }
    if (!c.includeHolding) options.push({ label: "継続保有が条件の優待も見る", patch: { includeHolding: true } });
  }
  if (c.maxInvestment !== null) {
    for (const b of SWIPE_BUDGETS) if (b.max > c.maxInvestment) options.push({ label: `予算の上限を${b.label}にする`, patch: { maxInvestment: b.max } });
    options.push({ label: "予算の上限を「指定なし」にする", patch: { maxInvestment: null } });
  }
  return options.map((o) => ({ ...o, count: eligible(list, { ...c, ...o.patch }, seen).length })).filter((o) => o.count > 0);
}

// ── 仕分け中の状態 ─────────────────────────────────────────

export type SwipeAction = "like" | "skip";
export type SkipReason = "unused" | "expensive" | "low-yield";

export type SwipeSession = {
  queue: Yutai[];
  liked: Yutai[];
  /** 「1枚戻す」用。仕分ける直前の状態を積む(見送り理由で外したカードもここから戻る) */
  history: { queue: Yutai[]; liked: Yutai[]; card: Yutai; action: SwipeAction }[];
};

export const startSession = (queue: Yutai[]): SwipeSession => ({ queue, liked: [], history: [] });

export function swipe(s: SwipeSession, action: SwipeAction): SwipeSession {
  const [card, ...queue] = s.queue;
  if (!card) return s;
  return {
    queue,
    liked: action === "like" ? [...s.liked, card] : s.liked,
    history: [...s.history, { queue: s.queue, liked: s.liked, card, action }],
  };
}

export function undo(s: SwipeSession): SwipeSession {
  const last = s.history[s.history.length - 1];
  return last ? { queue: last.queue, liked: last.liked, history: s.history.slice(0, -1) } : s;
}

/** 見送りの理由を今回の残りに反映する */
export function applySkipReason(s: SwipeSession, reason: SkipReason): SwipeSession {
  const last = s.history[s.history.length - 1];
  if (!last || last.action !== "skip") return s;
  const card = last.card;
  if (reason === "expensive") return { ...s, queue: s.queue.filter((y) => y.approxInvestment < card.approxInvestment) };
  if (reason === "low-yield") {
    const base = annualYield(card);
    if (base === null) return s;
    return { ...s, queue: s.queue.filter((y) => (annualYield(y) ?? Infinity) > base) };
  }
  const similar = (y: Yutai) =>
    y.brands.some((b) => card.brands.includes(b)) || (y.experienceTags ?? []).some((t) => card.experienceTags?.includes(t));
  const front = spreadCategories(s.queue.filter((y) => !similar(y)), [card]);
  return { ...s, queue: [...front, ...s.queue.filter(similar)] };
}
