"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  addFavorites,
  migrateSaved,
  removeFavorite,
  skipCode,
  toggleHeldCode,
  unskipCode,
  type SavedLists,
} from "@/lib/my-yutai";
import { safeStorage } from "@/lib/safe-storage";

type MyYutaiState = SavedLists & {
  toggleHeld: (code: string) => void;
  toggleWatch: (code: string) => void;
  setHeld: (codes: string[]) => void;
  /** お気に入りに追加する(上書きしない) */
  addWatch: (codes: string[]) => void;
  removeWatch: (code: string) => void;
  /** 削除の取り消し。元の追加日のまま戻す */
  restoreWatch: (code: string, addedAt: string | undefined) => void;
  skip: (code: string) => void;
  unskip: (code: string) => void;
  clearSkipped: () => void;
  replaceAll: (data: Partial<SavedLists> & Pick<SavedLists, "held" | "watch">) => void;
};

// 保有中・お気に入り・見送りの銘柄コードと、お気に入りの追加日だけをブラウザ(localStorage)に保存する。サーバーには送らない。
export const useMyYutaiStore = create<MyYutaiState>()(
  persist(
    (set) => ({
      held: [],
      watch: [],
      skipped: [],
      addedAt: {},
      toggleHeld: (code) => set((s) => toggleHeldCode(s, code)),
      toggleWatch: (code) =>
        set((s) => (s.watch.includes(code) ? removeFavorite(s, code) : addFavorites(s, [code], new Date().toISOString()))),
      setHeld: (codes) =>
        set((s) => ({ held: [...new Set(codes)], watch: s.watch.filter((c) => !codes.includes(c)) })),
      addWatch: (codes) => set((s) => addFavorites(s, codes, new Date().toISOString())),
      removeWatch: (code) => set((s) => removeFavorite(s, code)),
      restoreWatch: (code, addedAt) => set((s) => addFavorites(s, [code], addedAt)),
      skip: (code) => set((s) => skipCode(s, code)),
      unskip: (code) => set((s) => unskipCode(s, code)),
      clearSkipped: () => set({ skipped: [] }),
      replaceAll: ({ held, watch, skipped = [], addedAt = {} }) =>
        set({ held, watch: watch.filter((c) => !held.includes(c)), skipped, addedAt }),
    }),
    {
      name: "yutai-my",
      version: 2,
      // version を上げると migrate がない場合は保存内容が捨てられるため、必ず引き継ぐ
      migrate: (persisted) => migrateSaved(persisted),
      storage: createJSONStorage(() => safeStorage),
    }
  )
);
