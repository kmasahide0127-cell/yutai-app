// /swipe のカードの選び方(純粋関数)。データ本体は引数で受け取る。
import { BRANDS, BRAND_RETAILER_LINKS } from "@/lib/brand-data";
import { BUDGET_BANDS } from "@/lib/budget-bands";
import { hasHoldingCondition } from "@/lib/stock-list-filters";
import { SWIPE_CARDS, type CardEntry } from "@/lib/swipe-cards";
import { COUPON_SPEND, ENDING_SOON, LIMITED_TERM } from "@/lib/swipe-status";
import { formatYieldPercent } from "@/lib/yield-display";
import { hasActiveYutai, isAbolishedYutai } from "@/lib/yutai-helpers";
import type { Yutai } from "@/lib/yutai-types";

export const DECK_SIZE = 20;

/** 予算の上限(「100万円超」は指定なしと同じなので除く) */
export const SWIPE_BUDGETS = BUDGET_BANDS.filter((b) => b.key !== "over").map((b) => ({ max: b.max as number, label: b.label }));
export const YIELD_FLOORS = [0, 1, 2, 3] as const;

/** 使う場面。key は swipe-cards.ts の場面の1文字 */
export const SCENES = [
  { key: "E", label: "外食" },
  { key: "S", label: "スーパー・食料品" },
  { key: "F", label: "百貨店・衣服" },
  { key: "D", label: "日用品・家電" },
  { key: "T", label: "旅行・宿泊" },
  { key: "R", label: "交通" },
  { key: "P", label: "テーマパーク・映画" },
  { key: "K", label: "カラオケ・遊び・趣味" },
  { key: "B", label: "美容" },
  { key: "C", label: "通信・動画" },
  { key: "W", label: "使い道が広い(QUOカード・電子マネーなど)" },
  { key: "G", label: "商品が届く" },
] as const;

export const KIND_LABELS: Record<CardEntry[0], string> = {
  g: "商品・ギフト",
  m: "金券・ポイント(支払いに使える)",
  c: "割引券(買い物が必要)",
  r: "割引率・割引カード(使った額による)",
  f: "無料券・入場券",
  s: "選択制",
};

export const cardOf = (y: Yutai): CardEntry | undefined => SWIPE_CARDS[y.code];
export const scenesOf = (y: Yutai) => SCENES.filter((s) => cardOf(y)?.[1].includes(s.key));

export type SwipeConditions = {
  shops: string[];
  scenes: string[];
  maxInvestment: number | null;
  /** 優待利回りの下限(%)。0 は指定なし */
  minYield: number;
  includeHolding: boolean;
  /** 割引券・割引率の優待も見る */
  includeDiscount: boolean;
};

export const DEFAULT_CONDITIONS: SwipeConditions = {
  shops: [], scenes: [], maxInvestment: null, minYield: 1, includeHolding: false, includeDiscount: true,
};

// 診断の出費カテゴリ → 使う場面の初期値
const SCENE_OF_EXPENSE: Record<string, string[]> = {
  "外食・カフェ": ["E"], "自炊・食材": ["S"], "コンビニ・お菓子": ["S"], "日用品・ドラッグストア": ["D"],
  "衣服・ファッション": ["F"], "美容・スキンケア": ["B"], "通信費": ["C"], "交通・旅行": ["R", "T"],
  "エンタメ(映画・テーマパーク)": ["P"],
};

/** 保存済みの診断回答を初期値にする。予算は回答の金額を超えない最大の区分に寄せる */
export function conditionsFromOnboarding(a: { brands: string[]; expenseCategories: string[]; maxInvestment: number | null }): SwipeConditions {
  const max = a.maxInvestment;
  const largest = SWIPE_BUDGETS[SWIPE_BUDGETS.length - 1].max;
  const budget =
    max === null || max > largest ? null : ([...SWIPE_BUDGETS].reverse().find((b) => b.max <= max) ?? SWIPE_BUDGETS[0]).max;
  const scenes = [...new Set(a.expenseCategories.flatMap((e) => SCENE_OF_EXPENSE[e] ?? []))];
  return { ...DEFAULT_CONDITIONS, shops: a.brands, scenes, maxInvestment: budget };
}

/**
 * 継続保有の分類。once = 到達時に1回だけ(年換算しない)、annual = 条件を満たした後は毎年。
 * 短期でも受け取れて長期で増える優待は継続保有扱いにしない(null。年間価値は短期分)。
 */
export function holdClass(y: Yutai): "once" | "annual" | null {
  if (!hasHoldingCondition(y)) return null;
  return y.oneTimeBenefits?.length && y.annualValue <= 0 ? "once" : "annual";
}

/**
 * 年換算の利回り(%) = 年間優待価値 ÷ 必要投資額 × 100。
 * 算出不可・1回だけの優待・期間限定の優待は年換算せず null を返す。
 */
export function annualYield(y: Yutai): number | null {
  if (y.annualValueUnavailable || LIMITED_TERM[y.code] || y.annualValue <= 0 || y.approxInvestment <= 0) return null;
  return (y.annualValue / y.approxInvestment) * 100;
}

/** 年間価値が使った額の仮定による(利回りは参考値) */
export function isUsageBased(y: Yutai): boolean {
  const kind = cardOf(y)?.[0];
  return kind === "r" || kind === "c" || y.code in COUPON_SPEND || /利用状況|利用時|1回利用/.test(y.description);
}

/** カードと一覧で使う利回りの表示。年換算しないときは 0% と出さずにその言葉を出す */
export function yieldDisplay(y: Yutai): { value: string; notes: string[] } {
  if (y.annualValueUnavailable) return { value: "算出不可", notes: [] };
  if (annualYield(y) === null) return { value: "年換算しません", notes: [] };
  const notes: string[] = [];
  if (holdClass(y) === "annual") notes.push(y.holdingRequirement ? `${y.holdingRequirement}の保有後` : "継続保有後");
  if (isUsageBased(y)) notes.push("利用額による参考値");
  return { value: formatYieldPercent(y), notes };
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

export function sceneOptions(list: Yutai[]) {
  return SCENES.filter((s) => list.some((y) => hasActiveYutai(y) && cardOf(y)?.[1].includes(s.key)));
}

/** 対象外になる理由(空なら対象) */
export function exclusionReasons(y: Yutai, c: SwipeConditions, seen: ReadonlySet<string> = new Set()): string[] {
  if (!hasActiveYutai(y) || isAbolishedYutai(y)) return ["現在は優待を実施していない"];
  if (ENDING_SOON[y.code]) return ["優待が終了予定である"];
  if (seen.has(y.code)) return ["仕分け済みか保有中である"];
  const out: string[] = [];
  if (c.maxInvestment !== null && y.approxInvestment > c.maxInvestment) out.push("予算を超える");
  const kind = cardOf(y)?.[0];
  if (!c.includeDiscount && (kind === "c" || kind === "r")) out.push("割引券・割引カードを表示しない設定である");
  if (c.minYield > 0) {
    const hold = holdClass(y);
    const v = annualYield(y);
    if (hold && !c.includeHolding) out.push("継続保有が条件である");
    // 1回だけの優待は年換算しないため下限と比べない
    if (hold !== "once") {
      if (v === null) out.push("利回りを年換算できない");
      else if (v < c.minYield) out.push("利回りが下限に届かない");
    }
  }
  return out;
}

/** 予算・利回り・種類・仕分け済み・終了予定で除外した後の対象 */
export function eligible(list: Yutai[], c: SwipeConditions, seen: ReadonlySet<string> = new Set()): Yutai[] {
  return list.filter((y) => exclusionReasons(y, c, seen).length === 0);
}

/** 選んだ店のうち対象の銘柄が1つもないものについて、銘柄ごとの理由を返す */
export function shopExclusions(list: Yutai[], c: SwipeConditions, seen: ReadonlySet<string> = new Set()) {
  return c.shops.flatMap((shop) => {
    const rows = list.filter((y) => matchesShop(y, shop)).map((y) => ({ shop, code: y.code, name: y.name, reasons: exclusionReasons(y, c, seen) }));
    return rows.some((r) => r.reasons.length === 0) ? [] : rows;
  });
}

export function matchInfo(y: Yutai, c: SwipeConditions): { tier: number; reasons: string[] } {
  const shops = c.shops.filter((s) => matchesShop(y, s));
  const scenes = scenesOf(y).filter((s) => c.scenes.includes(s.key));
  const tier = shops.length ? 0 : scenes.length ? 1 : 2;
  const names = [...shops, ...scenes.map((s) => s.label.replace(/\(.*\)/, ""))];
  if (names.length) return { tier, reasons: [`選んだ${names.map((n) => `「${n}」`).join("")}に一致`] };
  const reasons: string[] = [];
  const budget = SWIPE_BUDGETS.find((b) => b.max === c.maxInvestment);
  if (budget) reasons.push(`予算の上限(${budget.label})以内`);
  const v = annualYield(y);
  if (c.minYield > 0 && v !== null && v >= c.minYield) reasons.push(`利回り${c.minYield}%以上`);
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

/** 店の一致 → 場面の一致の順。同じ強さでは利用額による参考値を後ろにし、利回りの高い順(年換算しないものは最後) */
export function buildDeck(list: Yutai[], c: SwipeConditions, seen: ReadonlySet<string> = new Set()): Yutai[] {
  const sorted = eligible(list, c, seen)
    .map((y) => ({ y, tier: matchInfo(y, c).tier, ref: isUsageBased(y) ? 1 : 0, v: annualYield(y) ?? -1 }))
    .sort((a, b) => a.tier - b.tier || a.ref - b.ref || b.v - a.v || a.y.code.localeCompare(b.y.code))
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
  if (!c.includeDiscount) options.push({ label: "割引券・割引カードも見る", patch: { includeDiscount: true } });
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
  // 「商品が届く」「使い道が広い」は広すぎるため、似ているとはみなさない
  const places = (y: Yutai) => scenesOf(y).filter((s) => s.key !== "G" && s.key !== "W").map((s) => s.key);
  const own = places(card);
  const similar = (y: Yutai) => y.brands.some((b) => card.brands.includes(b)) || places(y).some((k) => own.includes(k));
  const front = spreadCategories(s.queue.filter((y) => !similar(y)), [card]);
  return { ...s, queue: [...front, ...s.queue.filter(similar)] };
}
