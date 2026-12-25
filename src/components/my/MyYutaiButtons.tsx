"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMyYutaiStore } from "@/store/my-yutai-store";

/** 銘柄ページの「お気に入りに追加」「保有中にする」。状態はブラウザ内(localStorage)にだけ保存する */
export function MyYutaiButtons({ code }: { code: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { held, watch, toggleHeld, toggleWatch } = useMyYutaiStore();
  const isHeld = mounted && held.includes(code);
  const isWatch = mounted && watch.includes(code);
  const cls = (on: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors ${
      on ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted/50"
    }`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={isWatch} disabled={isHeld} className={cls(isWatch)} onClick={() => toggleWatch(code)}>
        {isWatch ? "★ お気に入り済み(解除)" : "☆ お気に入りに追加"}
      </button>
      <button type="button" aria-pressed={isHeld} className={cls(isHeld)} onClick={() => toggleHeld(code)}>
        {isHeld ? "✓ 保有中" : "保有中にする"}
      </button>
      {(isHeld || isWatch) && (
        <Link href="/my" className="text-xs text-primary underline">お気に入り・保有中を見る</Link>
      )}
    </div>
  );
}
