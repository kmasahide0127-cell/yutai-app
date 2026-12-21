// OGP画像(1200×630 PNG)をビルド前に生成して public/og/ に出力する(ランタイム生成はしない)。
//
// 実行: node --import ./scripts/ts-alias-register.mjs scripts/generate-og.mts
// 文言はすべて掲載データから作る。フォントは Noto Sans JP Bold(SIL OFL)。
// scripts/fonts/NotoSansJP-Bold.ttf があればそれを使い、無ければ Fontsource の
// japanese-700 WOFF をバージョン固定で取得して scripts/fonts にキャッシュする
// (バイナリをリポジトリに含めないための措置。取得元は jsDelivr 経由の npm パッケージ)。
// 画像が無いページは src/lib/seo.ts の ogImageUrl が default.png にフォールバックする。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { YUTAI_LIST, DATA_LAST_UPDATED, hasActiveYutai, isAbolishedYutai } from "../src/lib/yutai-data.ts";
import { ARTICLES } from "../src/lib/articles.ts";
import { GUIDES } from "../src/lib/guides.ts";
import { EXPENSE_SLUGS } from "../src/lib/expense-slugs.ts";
import { allLandingPages } from "../src/lib/landing-data.ts";
import { ogKeyFromPath } from "../src/lib/og-key.ts";

const OUT = path.join(process.cwd(), "public", "og");
mkdirSync(OUT, { recursive: true });
const fontDir = path.join(process.cwd(), "scripts", "fonts");
mkdirSync(fontDir, { recursive: true });
const localTtf = path.join(fontDir, "NotoSansJP-Bold.ttf");
const cachedWoff = path.join(fontDir, "noto-sans-jp-japanese-700-normal.woff");
let font: Buffer;
if (existsSync(localTtf)) {
  font = readFileSync(localTtf);
} else if (existsSync(cachedWoff)) {
  font = readFileSync(cachedWoff);
} else {
  const url = "https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-jp@5.2.5/files/noto-sans-jp-japanese-700-normal.woff";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`og font fetch failed: ${res.status} ${url}`);
  font = Buffer.from(await res.arrayBuffer());
  writeFileSync(cachedWoff, font);
}

type Card = { key: string; title: string; sub: string; foot?: string };

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

const cards: Card[] = [
  { key: "default", title: "優待マッチ", sub: "生活逆引き型 株主優待マッチング" },
  { key: "home", title: "優待マッチ", sub: "生活費・商品名・体験から、使える株主優待の候補を探す" },
  { key: "stocks", title: "株主優待 全銘柄一覧", sub: "並べ替え・予算・権利確定月で絞り込み" },
  { key: "articles", title: "データ分析記事", sub: "掲載データを集計して整理" },
  { key: "guide", title: "株主優待のガイド", sub: "始め方・権利付最終日・継続保有条件" },
  { key: "expense", title: "出費カテゴリから探す", sub: "生活費に使える株主優待の候補" },
  { key: ogKeyFromPath("/brands"), title: "ブランド別の株主優待", sub: "QUOカード・PayPay・新幹線など" },
];
for (const a of ARTICLES) cards.push({ key: ogKeyFromPath(`/articles/${a.slug}`), title: a.title, sub: "データ分析記事" });
for (const g of GUIDES) cards.push({ key: ogKeyFromPath(`/guide/${g.slug}`), title: g.title, sub: "ガイド" });
for (const [cat, slug] of Object.entries(EXPENSE_SLUGS)) cards.push({ key: ogKeyFromPath(`/expense/${slug}`), title: `${cat}に使える株主優待`, sub: "出費カテゴリから探す" });
for (const p of allLandingPages()) cards.push({ key: ogKeyFromPath(p.path), title: p.h1, sub: `${p.stocks.length}銘柄を掲載` });
for (const y of YUTAI_LIST.filter((y) => hasActiveYutai(y) && !isAbolishedYutai(y))) {
  cards.push({
    key: ogKeyFromPath(`/stocks/${y.code}`),
    title: `${y.name}(${y.code})`,
    sub: `株主優待｜必要投資額 ${yen(y.approxInvestment)}・${y.rightsMonths.map((m) => `${m}月`).join("・")}確定`,
  });
}

const el = (type: string, style: Record<string, unknown>, children?: unknown) => ({ type, props: { style, children } });

function layout(c: Card) {
  const size = c.title.length > 24 ? 52 : c.title.length > 14 ? 64 : 80;
  return el("div", { display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 72, background: "#0f4c3a", color: "#ffffff", fontFamily: "NotoSansJP" }, [
    el("div", { display: "flex", fontSize: 32, color: "#bfe3d4" }, "優待マッチ"),
    el("div", { display: "flex", flexDirection: "column", gap: 24 }, [
      el("div", { display: "flex", fontSize: size, lineHeight: 1.25 }, c.title),
      el("div", { display: "flex", fontSize: 34, color: "#d7efe5" }, c.sub),
    ]),
    el("div", { display: "flex", fontSize: 26, color: "#bfe3d4" }, `掲載データ取得日 ${DATA_LAST_UPDATED}｜情報提供のみ・投資判断はご自身の責任で`),
  ]);
}

const t0 = Date.now();
let n = 0;
for (const c of cards) {
  // 絵文字フォントは同梱しないため、ロゴの絵文字は描画できなくても本文に影響しない(欠字になる場合は文字列から外す)
  const svg = await satori(layout(c) as never, { width: 1200, height: 630, fonts: [{ name: "NotoSansJP", data: font, weight: 700, style: "normal" }] });
  writeFileSync(path.join(OUT, `${c.key}.png`), new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng());
  n++;
}
console.log(`og: ${n} images in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

