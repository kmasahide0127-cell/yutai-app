"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { toggleCode, type MyYutaiData } from "@/lib/my-yutai";

type MyYutaiState = Pick<MyYutaiData, "held" | "watch"> & {
  toggleHeld: (code: string) => void;
  toggleWatch: (code: string) => void;
  setHeld: (codes: string[]) => void;
  replaceAll: (data: Pick<MyYutaiData, "held" | "watch">) => void;
};

// 保有中・候補の銘柄コードをブラウザ(localStorage)にだけ保存する。サーバーには送らない。
export const useMyYutaiStore = create<MyYutaiState>()(
  persist(
    (set) => ({
      held: [],
      watch: [],
      // 保有にしたら候補からは外す(同じ銘柄が両方に出ないように)
      toggleHeld: (code) =>
        set((s) => {
          const held = toggleCode(s.held, code);
          return { held, watch: held.includes(code) ? s.watch.filter((c) => c !== code) : s.watch };
        }),
      toggleWatch: (code) => set((s) => (s.held.includes(code) ? s : { watch: toggleCode(s.watch, code) })),
      setHeld: (codes) => set((s) => ({ held: [...new Set(codes)], watch: s.watch.filter((c) => !codes.includes(c)) })),
      replaceAll: ({ held, watch }) => set({ held, watch: watch.filter((c) => !held.includes(c)) }),
    }),
    {
      name: "yutai-my",
      version: 1,
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? localStorage
          : { getItem: () => null, setItem: () => {}, removeItem: () => {} }
      ),
    }
  )
);
