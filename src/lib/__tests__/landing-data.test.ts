import { describe, expect, it } from "vitest";
import { allLandingPages, buildBrandPages, BRAND_PAGE_MIN_STOCKS } from "../landing-data";
import { BRAND_PAGE_SLUGS } from "../landing-slugs";

describe("着地ページ", () => {
  const pages = allLandingPages(new Date(2026, 11, 15));
  it("総数は40ページ以内", () => {
    expect(pages.length).toBeLessThanOrEqual(40);
  });
  it("パスが重複しない", () => {
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length);
  });
  it("title は全角32字程度(36字以内)、description は80〜120字", () => {
    for (const p of pages) {
      expect(p.title.length, p.path).toBeLessThanOrEqual(36);
      expect(p.description.length, p.path).toBeGreaterThanOrEqual(80);
      expect(p.description.length, p.path).toBeLessThanOrEqual(120);
    }
  });
  it("説明文は3文以上で、銘柄が1件以上ある", () => {
    for (const p of pages) {
      expect(p.sentences.length, p.path).toBeGreaterThanOrEqual(3);
      expect(p.stocks.length, p.path).toBeGreaterThan(0);
    }
  });
  it("ブランドは個別URLを持たない(全ブランドが10銘柄未満。10以上になったら個別ページを戻す)", () => {
    expect(pages.some((p) => p.kind === "brands")).toBe(false);
    for (const b of buildBrandPages()) {
      expect(b.stocks.length, b.slug).toBeLessThan(BRAND_PAGE_MIN_STOCKS);
      expect(b.path).toBe(`/brands#${b.slug}`);
    }
  });
  it("旧ブランドURLはすべて _redirects で /brands#slug へ301", async () => {
    const { readFileSync } = await import("node:fs");
    const r = readFileSync("public/_redirects", "utf8");
    for (const b of BRAND_PAGE_SLUGS) expect(r, b.slug).toContain(`/brands/${b.slug} /brands#${b.slug} 301`);
  });
  it("カレンダーは今月を含む6か月", () => {
    expect(pages.filter((p) => p.kind === "calendar").map((p) => p.slug)).toEqual([
      "2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05",
    ]);
  });
  it("2026年12月の権利付最終日は12月28日(月)", () => {
    const c = pages.find((p) => p.slug === "2026-12")!;
    expect(c.sentences[0]).toContain("12月28日(月)");
  });
});
