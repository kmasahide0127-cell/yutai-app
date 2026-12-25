"use client";

import { useEffect, useState } from "react";
import { useMyYutaiStore } from "@/store/my-yutai-store";

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/** ヘッダーの件数表示 */
export function FavoriteCount() {
  const mounted = useMounted();
  const count = useMyYutaiStore((s) => s.watch.length);
  return mounted && count > 0 ? <span className="tabular-nums">({count})</span> : null;
}

/** 一覧の行に置く追加・解除ボタン。保有中の銘柄には出さない */
export function FavoriteToggle({ code, name, className = "" }: { code: string; name: string; className?: string }) {
  const mounted = useMounted();
  const on = useMyYutaiStore((s) => s.watch.includes(code));
  const held = useMyYutaiStore((s) => s.held.includes(code));
  const toggle = useMyYutaiStore((s) => s.toggleWatch);
  if (mounted && held) return null;
  const active = mounted && on;
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? `${name}をお気に入りから解除` : `${name}をお気に入りに追加`}
      className={`inline-flex size-11 items-center justify-center text-lg ${active ? "text-primary" : "text-muted-foreground"} ${className}`}
      onClick={() => toggle(code)}
    >
      {active ? "★" : "☆"}
    </button>
  );
}
