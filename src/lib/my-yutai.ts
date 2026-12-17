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
  if (!held || !watch || !dismissed) return { ok: false, error: "銘柄コードの一覧が正しくありません" };
  if (!knownCodes) return { ok: true, data: { held, watch, dismissed }, skipped: 0 };
  const keep = (a: string[]) => a.filter((c) => knownCodes.has(c));
  const data = { held: keep(held), watch: keep(watch), dismissed: keep(dismissed) };
  const skipped = held.length + watch.length + dismissed.length - (data.held.length + data.watch.length + data.dismissed.length);
  return { ok: true, data, skipped };
}

/** 配列内のコードを付け外しする(同じコードは1つだけ) */
export function toggleCode(list: string[], code: string): string[] {
  return list.includes(code) ? list.filter((c) => c !== code) : [...list, code];
}
