import { BRAND_PAGE_SLUGS } from "@/lib/landing-slugs";
import { BENEFIT_KINDS, benefitKindOf } from "@/lib/article-stats";
import { recordDateLabel } from "@/lib/stock-guide";
import { hasHoldingCondition, BUDGET_BANDS, budgetBandOf } from "@/lib/stock-list-filters";
import { nextBusinessDay, rightsLastTradingDayFor } from "@/lib/trading-calendar";
import { YUTAI_LIST, isAnnualizedYutai, type Yutai } from "@/lib/yutai-data";

// 検索の着地ページ(/months /budget /types /calendar /brands)。
// 文章は掲載データから数え上げた事実だけで作る。数値・件数をここに直書きしない。

export type LandingKind = "months" | "budget" | "types" | "calendar" | "brands";

export type LandingPage = {
  kind: LandingKind;
  slug: string;
  path: string;
  /** <title>(サイト名は layout が付ける) */
  title: string;
  description: string;
  h1: string;
  /** 兄弟ページへのリンク表示名 */
  navLabel: string;
  /** データから生成した説明文(3文以上のページだけを作る) */
  sentences: string[];
  stocks: Yutai[];
  /** 確認元(sourceUrl)がない銘柄を含むか。含む場合は noindex */
  hasUnsourced: boolean;
  /** calendar のみ: 銘柄ごとの権利付最終日 */
  cumDates?: Map<string, string>;
};

const ACTIVE = YUTAI_LIST.filter(isAnnualizedYutai);

const yen = (n: number) => `${Math.round(n).toLocaleString("ja-JP")}円`;
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

function median(v: number[]): number {
  const a = [...v].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/** 一覧の共通の説明文。件数・継続保有条件の割合・代表的な優待の種類・必要投資額の幅を数える */
function describeList(list: Yutai[], scope: string): string[] {
  const n = list.length;
  const s: string[] = [];
  s.push(`${scope}は掲載データで${n}銘柄あり、年換算できる優待を実施中の${ACTIVE.length}銘柄の${pct(n, ACTIVE.length)}%にあたります。`);
  const hold = list.filter(hasHoldingCondition).length;
  s.push(`継続保有条件がある銘柄は${hold}銘柄(${pct(hold, n)}%)、条件がない銘柄は${n - hold}銘柄(${pct(n - hold, n)}%)です。`);
  const kinds = BENEFIT_KINDS.map((k) => ({ label: k.label, count: list.filter((y) => benefitKindOf(y)?.key === k.key).length }))
    .filter((k) => k.count > 0)
    .sort((a, b) => b.count - a.count);
  if (kinds.length >= 2) {
    s.push(`優待の種類(説明文のキーワードによる概算分類)で最も多いのは「${kinds[0].label}」の${kinds[0].count}銘柄、次いで「${kinds[1].label}」の${kinds[1].count}銘柄です。`);
  } else if (kinds.length === 1) {
    s.push(`優待の種類(説明文のキーワードによる概算分類)は「${kinds[0].label}」が${kinds[0].count}銘柄です。`);
  }
  const inv = list.map((y) => y.approxInvestment);
  s.push(`必要投資額は最小${yen(Math.min(...inv))}、中央値${yen(median(inv))}、最大${yen(Math.max(...inv))}です(株価基準日は各銘柄ページに記載)。`);
  return s;
}

function sortByValue(list: Yutai[]): Yutai[] {
  return [...list].sort((a, b) => b.annualValue - a.annualValue);
}

const unsourced = (list: Yutai[]) => list.some((y) => !y.sourceUrl);

/** description を 80〜120 字に収める(固定の補足を足し、超えたら削る) */
function fitDescription(base: string): string {
  const pad = "年間優待価値・必要投資額・利回り・継続保有条件を銘柄ごとに掲載しています(参考情報)。";
  let d = base;
  if (d.length < 80) d += pad;
  if (d.length > 120) d = d.slice(0, 119) + "…";
  return d;
}

// ── 権利確定月 ──
export function buildMonthPages(): LandingPage[] {
  const avg = Math.round((ACTIVE.reduce((t, y) => t + y.rightsMonths.length, 0) / 12) * 10) / 10;
  return Array.from({ length: 12 }, (_, i) => i + 1).flatMap((m) => {
    const list = sortByValue(ACTIVE.filter((y) => y.rightsMonths.includes(m)));
    const sentences = describeList(list, `${m}月に権利確定する銘柄`);
    sentences.push(`12か月の平均は${avg}銘柄で、${m}月は平均より${list.length >= avg ? "多い" : "少ない"}月です。`);
    if (sentences.length < 3) return [];
    return [{
      kind: "months" as const, slug: String(m), path: `/months/${m}`,
      title: `${m}月に権利確定する株主優待一覧｜銘柄数と必要投資額`,
      description: fitDescription(`${m}月に権利確定する株主優待は掲載データで${list.length}銘柄。継続保有条件のある銘柄は${list.filter(hasHoldingCondition).length}銘柄です。`),
      h1: `${m}月に権利確定する株主優待`, navLabel: `${m}月`,
      sentences, stocks: list, hasUnsourced: unsourced(list),
    }];
  });
}

// ── 予算帯(100万円超は対象外) ──
export function buildBudgetPages(): LandingPage[] {
  return BUDGET_BANDS.filter((b) => b.key !== "over").flatMap((b) => {
    const list = sortByValue(ACTIVE.filter((y) => budgetBandOf(y.approxInvestment) === b.key));
    const sentences = describeList(list, `必要投資額が${b.label}の銘柄`);
    const months = new Set(list.flatMap((y) => y.rightsMonths));
    sentences.push(`これらの銘柄の権利確定月は、12か月のうち${months.size}か月に分かれています。`);
    if (sentences.length < 3) return [];
    return [{
      kind: "budget" as const, slug: b.key, path: `/budget/${b.key}`,
      title: `必要投資額${b.label}の株主優待一覧｜権利確定月と優待の種類`,
      description: fitDescription(`必要投資額が${b.label}の株主優待は掲載データで${list.length}銘柄。権利確定月は${months.size}か月に分かれ、年間価値の高い順に並べています。`),
      h1: `必要投資額${b.label}の株主優待`, navLabel: b.label,
      sentences, stocks: list, hasUnsourced: unsourced(list),
    }];
  });
}

// ── 優待の種類(既存の BENEFIT_KINDS) ──
// タイトル・見出し用の短い呼び方(分類そのものは BENEFIT_KINDS を再利用)
const KIND_SHORT: Record<string, string> = {
  giftcard: "QUOカード・金券",
  ticket: "食事券・買物券",
  discount: "割引券・優待カード",
  point: "ポイント",
  goods: "自社商品・食品",
  ride: "乗車券・施設利用券",
};
export function buildTypePages(): LandingPage[] {
  return BENEFIT_KINDS.flatMap((k) => {
    const list = sortByValue(ACTIVE.filter((y) => benefitKindOf(y)?.key === k.key));
    const sentences = describeList(list, `優待の種類が「${k.label}」の銘柄`);
    const months = new Set(list.flatMap((y) => y.rightsMonths));
    sentences.push(`権利確定月は12か月のうち${months.size}か月にわたります。分類は説明文のキーワードによる概算です。`);
    if (sentences.length < 3 || list.length === 0) return [];
    return [{
      kind: "types" as const, slug: k.key, path: `/types/${k.key}`,
      title: `${KIND_SHORT[k.key] ?? k.label}の株主優待一覧｜権利確定月と必要投資額`,
      description: fitDescription(`${KIND_SHORT[k.key] ?? k.label}の株主優待は掲載データで${list.length}銘柄。権利確定月は${months.size}か月にわたり、必要投資額の中央値は${yen(median(list.map((y) => y.approxInvestment)))}です。`),
      h1: `${KIND_SHORT[k.key] ?? k.label}の株主優待`, navLabel: KIND_SHORT[k.key] ?? k.label,
      sentences, stocks: list, hasUnsourced: unsourced(list),
    }];
  });
}

// ── ブランド(既に診断・検索で出している brands の関係のみ。銘柄が2つ以上あるブランドの上位) ──
// 掲載銘柄が BRAND_PAGE_MIN_STOCKS 未満のブランドは個別ページにせず、/brands の1ページに見出し付きで並べる
// (個別ページは本文が短く内容も似通うため。旧URL /brands/[slug] は public/_redirects で /brands#slug へ301)。
// 現在は全ブランドが10銘柄未満のため個別ページのルートは置いていない。10銘柄以上になったらテストが知らせる
export const BRAND_PAGE_MIN_STOCKS = 10;

export function buildBrandPages(): LandingPage[] {
  return BRAND_PAGE_SLUGS.flatMap(({ slug, brand }) => {
    const list = sortByValue(ACTIVE.filter((y) => y.brands.includes(brand)));
    if (list.length < 2) return [];
    const sentences = describeList(list, `「${brand}」に関係する銘柄`);
    if (sentences.length < 3) return [];
    return [{
      kind: "brands" as const, slug, path: `/brands#${slug}`,
      title: `${brand}に関係する株主優待一覧｜権利確定月と必要投資額`,
      description: fitDescription(`${brand}に関係する株主優待は掲載データで${list.length}銘柄。診断・商品名検索で対応づけている銘柄だけを、年間価値の高い順に並べています。`),
      h1: `${brand}に関係する株主優待`, navLabel: brand,
      sentences, stocks: list, hasUnsourced: unsourced(list),
    }];
  });
}

// ── 権利付最終日カレンダー(今月を含む向こう6か月) ──
export function calendarMonths(today: Date = new Date()): Array<{ year: number; month: number }> {
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
}

const WD = ["日", "月", "火", "水", "木", "金", "土"];
const md = (d: Date) => `${d.getMonth() + 1}月${d.getDate()}日(${WD[d.getDay()]})`;

export function buildCalendarPages(today: Date = new Date()): LandingPage[] {
  return calendarMonths(today).flatMap(({ year, month }) => {
    const list = sortByValue(ACTIVE.filter((y) => y.rightsMonths.includes(month)));
    const cumDates = new Map<string, string>();
    for (const y of list) cumDates.set(y.code, md(recordDateLabel(y, { year, month }).cum));
    const cum = rightsLastTradingDayFor(new Date(year, month, 0));
    const sentences = [
      `${year}年${month}月末が基準日の銘柄の権利付最終日は、${md(cum)}です(受渡日が約定日の2営業日後であることと、東証の休業日を考慮した計算)。`,
      `権利落ち日は${md(nextBusinessDay(cum))}で、この日以降に買った株式では${month}月の基準日の優待は対象になりません。`,
      ...describeList(list, `${month}月に権利確定する銘柄`),
    ];
    const dist = new Set(cumDates.values());
    if (dist.size > 1) sentences.push(`優待内容に月末以外の基準日が書かれている銘柄は、銘柄ごとに権利付最終日が異なります(下の表のとおり)。`);
    return [{
      kind: "calendar" as const, slug: `${year}-${String(month).padStart(2, "0")}`, path: `/calendar/${year}-${String(month).padStart(2, "0")}`,
      title: `${year}年${month}月の権利付最終日と対象の株主優待一覧`,
      description: fitDescription(`${year}年${month}月末が基準日の株主優待の権利付最終日は${md(cum)}。対象は掲載データで${list.length}銘柄で、銘柄ごとの権利付最終日を一覧にしています。`),
      h1: `${year}年${month}月の権利付最終日と対象の株主優待`, navLabel: `${year}年${month}月`,
      sentences, stocks: list, hasUnsourced: unsourced(list), cumDates,
    }];
  });
}

/** 個別URLを持つ着地ページ(sitemap・OGP画像の対象)。ブランドは /brands の1ページにまとめたため含めない */
export function allLandingPages(today: Date = new Date()): LandingPage[] {
  return [...buildMonthPages(), ...buildBudgetPages(), ...buildTypePages(), ...buildCalendarPages(today)];
}
