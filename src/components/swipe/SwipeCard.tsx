"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { annualYield, type SwipeAction } from "@/lib/swipe";
import { hasHoldingCondition } from "@/lib/stock-list-filters";
import { formatPriceBasisDate, isVerifiedYutai } from "@/lib/yutai-helpers";
import { formatYieldPercent } from "@/lib/yield-display";
import type { Yutai } from "@/lib/yutai-types";

const SWIPE_DISTANCE = 90;
// 画面端から始まる操作は、iPhone の「戻る」と競合するため扱わない
const EDGE = 24;

export function SwipeCard({ yutai, reasons, onSwipe }: { yutai: Yutai; reasons: string[]; onSwipe: (a: SwipeAction) => void }) {
  const [dx, setDx] = useState(0);
  const [open, setOpen] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);

  const reset = () => {
    start.current = null;
    setDx(0);
  };

  // 年換算しない理由があるときは、0円・0%ではなくその言葉を出す
  const notAnnual = yutai.annualValueUnavailable ? "算出不可" : annualYield(yutai) === null ? "年換算しません" : null;

  return (
    <div
      className="relative min-h-0 flex-1 touch-pan-y select-none overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-md transition-transform motion-reduce:transition-none"
      style={{ transform: `translateX(${dx}px) rotate(${dx / 30}deg)`, transitionDuration: start.current ? "0ms" : "150ms" }}
      onPointerDown={(e) => {
        moved.current = false;
        if (e.clientX < EDGE || e.clientX > window.innerWidth - EDGE || (e.target as HTMLElement).closest("a,button")) return;
        start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const x = e.clientX - start.current.x;
        const y = e.clientY - start.current.y;
        if (!moved.current) {
          if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
          moved.current = true;
          // 縦方向の動きはスクロールとして扱う
          if (Math.abs(y) > Math.abs(x)) return reset();
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        setDx(x);
      }}
      onPointerUp={() => {
        const distance = dx;
        reset();
        if (Math.abs(distance) >= SWIPE_DISTANCE) onSwipe(distance > 0 ? "like" : "skip");
      }}
      onPointerCancel={reset}
      onClick={(e) => {
        if (!moved.current && !(e.target as HTMLElement).closest("a,button")) setOpen((v) => !v);
      }}
    >
      {Math.abs(dx) > 20 && (
        <p
          aria-hidden="true"
          className={`pointer-events-none absolute top-3 rounded-lg border-2 bg-background px-3 py-1 text-lg font-bold ${
            dx > 0 ? "left-3 border-primary text-primary" : "right-3 border-muted-foreground text-muted-foreground"
          }`}
        >
          {dx > 0 ? "気になる" : "見送り"}
        </p>
      )}

      <h2 className={`text-xl font-bold leading-snug ${open ? "" : "line-clamp-6"}`}>{yutai.description}</h2>

      {reasons.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="表示した理由">
          {reasons.map((r) => (
            <li key={r} className="rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">{r}</li>
          ))}
        </ul>
      )}

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center tabular-nums">
        {[
          ["必要投資額", `${yutai.approxInvestment.toLocaleString("ja-JP")}円`],
          ["年間優待価値(試算)", notAnnual ?? `${yutai.annualValue.toLocaleString("ja-JP")}円`],
          ["優待利回り", notAnnual ?? formatYieldPercent(yutai)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-muted/40 px-1 py-2">
            <dt className="text-[11px] text-muted-foreground">{label}</dt>
            <dd className="text-sm font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-right text-[11px] text-muted-foreground">株価: {formatPriceBasisDate(yutai)}</p>

      <p className="mt-2 text-sm">
        権利確定月: {yutai.rightsMonths.map((m) => `${m}月`).join("・")}
        {hasHoldingCondition(yutai) && <span className="block">継続保有条件: {yutai.holdingRequirement ?? "あり"}</span>}
      </p>

      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{yutai.name}</span>
        <span className="text-xs text-muted-foreground">({yutai.code})</span>
        <span className="rounded-md border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">
          {isVerifiedYutai(yutai) ? "✓ 検証済み" : "参考情報"}
        </span>
      </p>

      <button type="button" aria-expanded={open} className="mt-2 min-h-11 text-xs text-primary underline" onClick={() => setOpen((v) => !v)}>
        {open ? "詳細を閉じる" : "詳細を見る"}
      </button>
      {open && (
        <div className="space-y-1 rounded-lg bg-muted/40 p-3 text-xs">
          <p>必要株数: {yutai.minShares.toLocaleString("ja-JP")}株以上</p>
          {yutai.brands.length > 0 && <p>関連する店・サービス: {yutai.brands.join("、")}</p>}
          <Link href={`/stocks/${yutai.code}`} className="inline-flex min-h-11 items-center text-primary underline">
            銘柄ページを開く
          </Link>
        </div>
      )}
    </div>
  );
}
