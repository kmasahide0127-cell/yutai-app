"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { SwipeConditions } from "@/lib/swipe";
import { safeStorage } from "@/lib/safe-storage";

// /swipe で選んだ条件(ブラウザ内にだけ保存)
export const useSwipeStore = create<{ conditions: SwipeConditions | null; save: (c: SwipeConditions) => void }>()(
  persist((set) => ({ conditions: null, save: (conditions) => set({ conditions }) }), {
    name: "yutai-swipe",
    version: 1,
    storage: createJSONStorage(() => safeStorage),
  })
);
