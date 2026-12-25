// お気に入りの確認画面と保存用リンク(純粋関数)
import { annualYield } from "@/lib/swipe";
import { hasActiveYutai } from "@/lib/yutai-helpers";
import type { Yutai } from "@/lib/yutai-types";

const PREFIX = "#fav=";
const CODE = /^[0-9][0-9A-Z]{3}$/;

/** 保存用リンク。銘柄コードだけを # 以降に入れる(# 以降はサーバーに送られない) */
export function buildFavoriteLink(origin: string, codes: string[]): string {
  return `${origin}/my${PREFIX}${codes.join(",")}`;
}

/** location.hash から銘柄コードを取り出す。形式が違うもの・掲載データにないもの・重複は無視する */
export function parseFavoriteHash(hash: string, known: ReadonlySet<string>): string[] {
  if (!hash.startsWith(PREFIX)) return [];
  return [...new Set(hash.slice(PREFIX.length).split(",").filter((c) => CODE.test(c) && known.has(c)))];
}

export const FAVORITE_SORTS = [
  { key: "added", label: "追加が新しい順" },
  { key: "yield", label: "利回り" },
  { key: "invest", label: "必要投資額" },
  { key: "month", label: "権利確定月が近い順" },
] as const;
export type FavoriteSort = (typeof FAVORITE_SORTS)[number]["key"];

export type FavoriteRow = { code: string; addedAt?: string; yutai?: Yutai; status: "active" | "abolished" | "unknown" };

/** 保存しているのはコードと追加日だけ。内容は表示のたびに最新データから引く */
export function favoriteRows(codes: string[], addedAt: Record<string, string>, byCode: ReadonlyMap<string, Yutai>): FavoriteRow[] {
  return codes.map((code) => {
    const yutai = byCode.get(code);
    const status = !yutai ? "unknown" : hasActiveYutai(yutai) ? "active" : "abolished";
    return { code, addedAt: addedAt[code], yutai, status };
  });
}

/** 並べ替え。値がないもの(廃止・情報なし・年換算しない)は末尾 */
export function sortFavorites(rows: FavoriteRow[], sort: FavoriteSort, today: Date = new Date()): FavoriteRow[] {
  const month = today.getMonth() + 1;
  // 小さいほど先
  const key = (r: FavoriteRow): number => {
    if (sort === "added") return r.addedAt ? -Date.parse(r.addedAt) : Infinity;
    if (!r.yutai || r.status !== "active") return Infinity;
    if (sort === "invest") return r.yutai.approxInvestment;
    if (sort === "yield") {
      const v = annualYield(r.yutai);
      return v === null ? Number.MAX_VALUE : -v;
    }
    return Math.min(...r.yutai.rightsMonths.map((m) => (m - month + 12) % 12));
  };
  // 追加日がない(以前から保存していた)ものは、後から追加した順
  const base = [...rows].reverse();
  return base.sort((a, b) => {
    const x = key(a);
    const y = key(b);
    return x === y ? 0 : x - y;
  });
}
