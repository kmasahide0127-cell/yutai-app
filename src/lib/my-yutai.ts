// 「マイ優待」(保有中・候補)のバックアップ形式と検証。データはすべてブラウザ内に保存し、サーバーには送らない。

export const MY_YUTAI_FORMAT = "yutai-match/my-yutai" as const;
export const MY_YUTAI_VERSION = 1 as const;

export type MyYutaiData = {
  /** 保有中の銘柄コード */
  held: string[];
  /** 候補(気になる)銘柄コード */
  watch: string[];
  /** 「興味なし」にした銘柄コード(診断結果から除外) */
  dismissed: string[];
  /** /swipe で「見送り」にした銘柄コード(診断結果には影響しない)。以前のバックアップにはない */
  skipped?: string[];
  /** お気に入り(watch)の追加日時。以前から保存していた銘柄にはない */
  addedAt?: Record<string, string>;
};

export type MyYutaiBackup = MyYutaiData & {
  format: typeof MY_YUTAI_FORMAT;
  version: typeof MY_YUTAI_VERSION;
  exportedAt: string;
};

export function buildBackup(data: MyYutaiData, now: Date = new Date()): MyYutaiBackup {
  return { format: MY_YUTAI_FORMAT, version: MY_YUTAI_VERSION, exportedAt: now.toISOString(), ...data };
}

// 証券コードは4桁(数字または末尾英字を含む新コード)。それ以外は読み込まない
const CODE = /^[0-9][0-9A-Z]{3}$/;
const codes = (v: unknown): string[] | null =>
  Array.isArray(v) && v.every((x) => typeof x === "string") ? [...new Set((v as string[]).filter((x) => CODE.test(x)))] : null;

/**
 * バックアップJSONを検証して読み込む。形式が違う・壊れている場合は理由つきで失敗を返す。
 * knownCodes を渡すと、掲載データにない銘柄コードを除外し、その件数を返す。
 */
export function parseBackup(
  text: string,
  knownCodes?: Set<string>
): { ok: true; data: MyYutaiData; skipped: number } | { ok: false; error: string } {
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    return { ok: false, error: "JSONとして読み込めませんでした" };
  }
  if (typeof obj !== "object" || obj === null) return { ok: false, error: "形式が正しくありません" };
  const o = obj as Record<string, unknown>;
  if (o.format !== MY_YUTAI_FORMAT) return { ok: false, error: "優待マッチのバックアップファイルではありません" };
  if (o.version !== MY_YUTAI_VERSION) return { ok: false, error: "対応していないバージョンです" };
  const held = codes(o.held);
  const watch = codes(o.watch);
  const dismissed = codes(o.dismissed ?? []);
  const skipped = codes(o.skipped ?? []);
  if (!held || !watch || !dismissed || !skipped) return { ok: false, error: "銘柄コードの一覧が正しくありません" };
  const keep = (list: string[]) => (knownCodes ? list.filter((c) => knownCodes.has(c)) : list);
  const data: MyYutaiData = { held: keep(held), watch: keep(watch), dismissed: keep(dismissed) };
  const extra = keep(skipped);
  if (extra.length) data.skipped = extra;
  const addedAt = pickDates(o.addedAt, data.watch);
  if (Object.keys(addedAt).length) data.addedAt = addedAt;
  const total = held.length + watch.length + dismissed.length + skipped.length;
  const kept = data.held.length + data.watch.length + data.dismissed.length + extra.length;
  return { ok: true, data, skipped: total - kept };
}

function pickDates(v: unknown, list: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof v !== "object" || v === null) return out;
  for (const code of list) {
    const d = (v as Record<string, unknown>)[code];
    if (typeof d === "string" && !Number.isNaN(Date.parse(d))) out[code] = d;
  }
  return out;
}

// ── 端末内に保存する一覧の操作(ストアから使う純粋関数) ─────────────

export type SavedLists = {
  held: string[];
  /** お気に入り(以前の「候補」) */
  watch: string[];
  skipped: string[];
  addedAt: Record<string, string>;
};

const without = (list: string[], code: string) => list.filter((c) => c !== code);
const withoutKey = (map: Record<string, string>, code: string) => {
  const next = { ...map };
  delete next[code];
  return next;
};

/** お気に入りに追加する(既存は上書きしない)。保有中の銘柄は追加しない */
export function addFavorites(s: SavedLists, list: string[], now: string | undefined): SavedLists {
  const add = [...new Set(list)].filter((c) => !s.watch.includes(c) && !s.held.includes(c));
  if (!add.length) return s;
  const addedAt = { ...s.addedAt };
  if (now) for (const c of add) addedAt[c] = now;
  return { ...s, watch: [...s.watch, ...add], skipped: s.skipped.filter((c) => !add.includes(c)), addedAt };
}

export function removeFavorite(s: SavedLists, code: string): SavedLists {
  return { ...s, watch: without(s.watch, code), addedAt: withoutKey(s.addedAt, code) };
}

export function skipCode(s: SavedLists, code: string): SavedLists {
  return s.skipped.includes(code) ? s : { ...s, skipped: [...s.skipped, code] };
}

export function unskipCode(s: SavedLists, code: string): SavedLists {
  return { ...s, skipped: without(s.skipped, code) };
}

/** 保有中の付け外し。保有にしたらお気に入りからは外す(同じ銘柄が両方に出ないように) */
export function toggleHeldCode(s: SavedLists, code: string): SavedLists {
  const held = toggleCode(s.held, code);
  return held.includes(code) ? { ...removeFavorite(s, code), held } : { ...s, held };
}

/** localStorage の旧版(v1: held / watch のみ)を引き継ぐ。追加日は分からないので作らない */
export function migrateSaved(persisted: unknown): SavedLists {
  const o = (typeof persisted === "object" && persisted !== null ? persisted : {}) as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  const watch = list(o.watch);
  return { held: list(o.held), watch, skipped: list(o.skipped), addedAt: pickDates(o.addedAt, watch) };
}

/** 配列内のコードを付け外しする(同じコードは1つだけ) */
export function toggleCode(list: string[], code: string): string[] {
  return list.includes(code) ? list.filter((c) => c !== code) : [...list, code];
}
