"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMyYutaiStore } from "@/store/my-yutai-store";

/** 銘柄ページの「候補に保存」「保有中にする」。状態はブラウザ内(localStorage)にだけ保存する */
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
        {isWatch ? "★ 候補に保存済み" : "☆ 候補に保存"}
      </button>
      <button type="button" aria-pressed={isHeld} className={cls(isHeld)} onClick={() => toggleHeld(code)}>
        {isHeld ? "✓ 保有中" : "保有中にする"}
      </button>
      {(isHeld || isWatch) && (
        <Link href="/my" className="text-xs text-primary underline">マイ優待で見る</Link>
      )}
    </div>
  );
}
