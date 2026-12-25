import { describe, expect, it } from "vitest";
import { buildFavoriteLink, favoriteRows, parseFavoriteHash, sortFavorites } from "@/lib/favorites";
import {
  addFavorites,
  buildBackup,
  migrateSaved,
  parseBackup,
  removeFavorite,
  skipCode,
  toggleHeldCode,
  unskipCode,
} from "@/lib/my-yutai";
import { YUTAI_LIST } from "@/lib/yutai-data";

const empty = { held: [], watch: [], skipped: [], addedAt: {} };

describe("既存データの引き継ぎ", () => {
  it("v1 の保有・候補を消さずに引き継ぐ", () => {
    expect(migrateSaved({ held: ["9201"], watch: ["7806", "3048"] })).toEqual({
      held: ["9201"], watch: ["7806", "3048"], skipped: [], addedAt: {},
    });
    expect(migrateSaved(null)).toEqual(empty);
  });
  it("以前のバックアップも、追加日つきのバックアップも読める", () => {
    const old = JSON.stringify(buildBackup({ held: [], watch: ["7806"], dismissed: [] }));
    expect(parseBackup(old)).toMatchObject({ ok: true, data: { watch: ["7806"] } });
    const now = JSON.stringify(buildBackup({ held: [], watch: ["7806"], dismissed: [], skipped: ["3048"], addedAt: { "7806": "2026-12-25T00:00:00.000Z" } }));
    expect(parseBackup(now)).toMatchObject({ ok: true, data: { skipped: ["3048"], addedAt: { "7806": "2026-12-25T00:00:00.000Z" } } });
  });
});

describe("お気に入りの保存", () => {
  it("追加は上書きせず、見送りから移る。取り消しで元に戻る", () => {
    const a = addFavorites(skipCode(empty, "7806"), ["7806"], "2026-01-01");
    expect(a).toMatchObject({ watch: ["7806"], skipped: [], addedAt: { "7806": "2026-01-01" } });
    expect(addFavorites(a, ["7806"], "2026-02-02").addedAt["7806"]).toBe("2026-01-01");
    expect(removeFavorite(a, "7806")).toEqual(empty);
    expect(unskipCode(skipCode(empty, "1111"), "1111")).toEqual(empty);
    expect(toggleHeldCode(a, "7806")).toMatchObject({ held: ["7806"], watch: [], addedAt: {} });
  });
});

describe("保存用リンク", () => {
  const known = new Set(["7806", "3048"]);
  it("コードだけを # 以降に入れて復元できる", () => {
    const url = buildFavoriteLink("https://example.com", ["7806", "3048"]);
    expect(url).toBe("https://example.com/my#fav=7806,3048");
    expect(parseFavoriteHash(new URL(url).hash, known)).toEqual(["7806", "3048"]);
  });
  it("不正なコードは無視する", () => {
    expect(parseFavoriteHash("#fav=7806,abc,<x>,9999,7806", known)).toEqual(["7806"]);
    expect(parseFavoriteHash("#other", known)).toEqual([]);
  });
});

describe("一覧", () => {
  const byCode = new Map(YUTAI_LIST.map((y) => [y.code, y]));
  it("廃止・情報なしを区別し、追加が新しい順に並べる", () => {
    const rows = favoriteRows(["3333", "0000", "7806"], { "7806": "2026-02-01", "3333": "2026-01-01" }, byCode);
    expect(rows.map((r) => r.status)).toEqual(["abolished", "unknown", "active"]);
    expect(sortFavorites(rows, "added").map((r) => r.code)).toEqual(["7806", "3333", "0000"]);
    expect(sortFavorites(rows, "invest")[0].code).toBe("7806");
  });
});
