import { describe, expect, it } from "vitest";
import { buildBackup, parseBackup, toggleCode } from "../my-yutai";

describe("マイ優待のバックアップ", () => {
  it("書き出したものをそのまま読み込める", () => {
    const b = buildBackup({ held: ["9201"], watch: ["417A"], dismissed: [] }, new Date("2026-12-16T00:00:00Z"));
    const r = parseBackup(JSON.stringify(b));
    expect(r).toEqual({ ok: true, data: { held: ["9201"], watch: ["417A"], dismissed: [] }, skipped: 0 });
  });
  it("壊れたJSON・別形式は理由つきで失敗する", () => {
    expect(parseBackup("{").ok).toBe(false);
    expect(parseBackup(JSON.stringify({ format: "other" })).ok).toBe(false);
  });
  it("不正なコードと掲載外のコードは除外し、除外件数を返す", () => {
    const b = { ...buildBackup({ held: ["9201", "abc", "9201"], watch: ["0000"], dismissed: [] }) };
    const r = parseBackup(JSON.stringify(b), new Set(["9201"]));
    expect(r).toEqual({ ok: true, data: { held: ["9201"], watch: [], dismissed: [] }, skipped: 1 });
  });
  it("toggleCode", () => {
    expect(toggleCode(["1"], "1")).toEqual([]);
    expect(toggleCode([], "1")).toEqual(["1"]);
  });
});

import { summarizeHoldings, upcomingDeadlines } from "../my-yutai-schedule";
import type { Yutai } from "../yutai-types";

const y = (o: Partial<Yutai>) =>
  ({ code: "1", name: "A", annualValue: 1000, approxInvestment: 100000, rightsMonths: [12], description: "", brands: [], status: "active", ...o }) as Yutai;

describe("マイ優待の予定", () => {
  it("60日以内の権利付最終日を近い順に返す(2026-12-16起点)", () => {
    const r = upcomingDeadlines([y({ code: "2", rightsMonths: [3] }), y({ code: "1", rightsMonths: [12] })], new Date(2026, 11, 16));
    expect(r.map((d) => d.yutai.code)).toEqual(["1"]);
    expect(r[0].daysLeft).toBe(12); // 2026-12-28
  });
  it("保有の合計と月別", () => {
    const s = summarizeHoldings([y({ rightsMonths: [3, 9] }), y({ code: "2", rightsMonths: [3] })]);
    expect(s.coveredMonths).toBe(2);
    expect(s.months[2].length).toBe(2);
    expect(s.totalAnnualValue).toBe(2000);
  });
});
