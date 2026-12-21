import { describe, expect, it } from "vitest";
import { EDITORIALS } from "../editorials";
import { YUTAI_LIST, isAnnualizedYutai } from "../yutai-data";
import { isAbolishedYutai } from "../yutai-helpers";

const BANNED = ["おすすめ", "お得", "買うべき", "売るべき", "目標株価", "絶対", "確実", "買い時", "今が"];
const sentences = (e: { fit: string[]; cautions: string[] }) =>
  [...e.fit, ...e.cautions].join("").split("。").filter((s) => s.trim().length > 0).length;

describe("手書き解説", () => {
  it("30銘柄、すべて年換算できる実施中の銘柄", () => {
    expect(Object.keys(EDITORIALS).length).toBe(30);
    for (const code of Object.keys(EDITORIALS)) {
      const y = YUTAI_LIST.find((x) => x.code === code);
      expect(y, code).toBeDefined();
      expect(isAnnualizedYutai(y!) && !isAbolishedYutai(y!), code).toBe(true);
    }
  });
  it("向く人と注意点の両方があり、合わせて3〜5文", () => {
    for (const [code, e] of Object.entries(EDITORIALS)) {
      expect(e.fit.length, code).toBeGreaterThan(0);
      expect(e.cautions.length, code).toBeGreaterThan(0);
      expect(sentences(e), code).toBeGreaterThanOrEqual(3);
      expect(sentences(e), code).toBeLessThanOrEqual(5);
    }
  });
  it("勧誘・断定の表現を使わない", () => {
    for (const [code, e] of Object.entries(EDITORIALS)) {
      const t = [...e.fit, ...e.cautions].join("");
      for (const w of BANNED) expect(t.includes(w), `${code}: ${w}`).toBe(false);
    }
  });
  it("文面が銘柄ごとに異なる(同じ文を2銘柄で使わない)", () => {
    const all = Object.values(EDITORIALS).flatMap((e) => [...e.fit, ...e.cautions]);
    expect(new Set(all).size).toBe(all.length);
  });
});
