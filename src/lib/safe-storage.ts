// localStorage が使えない環境(プライベートモード・保存の拒否・容量超過)でも画面を動かすための保存先
import type { StateStorage } from "zustand/middleware";

export const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      // 保存できなくても操作は続ける(画面には canSave() の結果で知らせる)
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {}
  },
};

export function canSave(): boolean {
  try {
    localStorage.setItem("yutai-probe", "1");
    localStorage.removeItem("yutai-probe");
    return true;
  } catch {
    return false;
  }
}
