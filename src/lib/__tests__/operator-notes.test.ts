import { describe, expect, it } from "vitest";
import { operatorNotesFor, OPERATOR_NOTES } from "../operator-notes";

describe("運営者メモ", () => {
  it("未記入・空白だけなら表示しない", () => {
    expect(operatorNotesFor("months", "/months/3", {})).toEqual([]);
    expect(operatorNotesFor("months", "/months/3", { "/months/3": ["", "  "] })).toEqual([]);
  });
  it("月別・予算別・種類別だけが対象", () => {
    const n = { "/months/3": ["メモ"], "/calendar/2026-12": ["メモ"] };
    expect(operatorNotesFor("months", "/months/3", n)).toEqual(["メモ"]);
    expect(operatorNotesFor("calendar", "/calendar/2026-12", n)).toEqual([]);
  });
  it("キーは着地ページのパス形式", () => {
    for (const k of Object.keys(OPERATOR_NOTES)) expect(k).toMatch(/^\/(months|budget|types)\/[a-z0-9-]+$/);
  });
});
