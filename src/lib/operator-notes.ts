// 着地ページ(月別・予算別・種類別)に載せる「運営者メモ」。データから生成する説明文とは別に、運営者が書く。
//
// キーはページのパス(例: "/months/3"、"/budget/under-10man"、"/types/giftcard")。値は段落の配列。
// 空のページ・空文字だけのページではメモ欄を表示しない。数値を書く場合はデータや公式資料で確かめたものだけにする。
export const OPERATOR_NOTES: Record<string, string[]> = {};

/** メモ欄の対象になる着地ページの種類 */
export const OPERATOR_NOTE_KINDS = ["months", "budget", "types"] as const;

/** 表示する段落(空白だけの段落は除く)。対象外の種類・未記入なら空配列 */
export function operatorNotesFor(kind: string, path: string, notes: Record<string, string[]> = OPERATOR_NOTES): string[] {
  if (!(OPERATOR_NOTE_KINDS as readonly string[]).includes(kind)) return [];
  return (notes[path] ?? []).map((s) => s.trim()).filter((s) => s.length > 0);
}
