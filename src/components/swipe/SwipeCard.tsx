"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { annualYield, cardOf, yieldDisplay, KIND_LABELS, type SwipeAction } from "@/lib/swipe";
import { couponSpendText, LIMITED_TERM } from "@/lib/swipe-status";
import { hasHoldingCondition } from "@/lib/stock-list-filters";
import { formatPriceBasisDate, isVerifiedYutai } from "@/lib/yutai-helpers";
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

  const [kind, , headline, note] = cardOf(yutai) ?? (["s", "", yutai.description] as const);
  const rate = yieldDisplay(yutai);
  // 年換算しないときは、年間価値も0円ではなくその言葉を出す
  const value = yutai.annualValueUnavailable || annualYield(yutai) === null ? rate.value : `${yutai.annualValue.toLocaleString("ja-JP")}円`;
  // 見出しの下の1行。重要な条件がなければ、割引券を使い切るのに必要な買い物額を出す
  const spend = couponSpendText(yutai.code);
  // 「◯円ごとに1枚」の注記は、必要な買い物額の文に含まれるため重ねて出さない
  const sub = [spend && note?.includes("ごとに1枚") ? null : note, spend].filter((t): t is string => Boolean(t));

  return (
    <div
      className="relative min-h-0 flex-1 touch-pan-y select-none overflow-y-auto rounded-2xl border border-border bg-card p-3 shadow-md transition-transform motion-reduce:transition-none"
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

      <h2 className="text-lg font-bold leading-snug">{headline}</h2>
      {sub.map((t) => (
        <p key={t} className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{t}</p>
      ))}

      <p className="mt-1.5 flex gap-1.5 overflow-hidden whitespace-nowrap text-[11px]">
        <span className="shrink-0 rounded-md border border-border px-1.5 py-0.5">{KIND_LABELS[kind]}</span>
        <button type="button" aria-expanded={open} className="ml-auto shrink-0 px-1 text-xs text-primary underline" onClick={() => setOpen((v) => !v)}>
          {open ? "閉じる" : "詳細を見る"}
        </button>
      </p>
      {reasons.length > 0 && (
        <p className="mt-1 truncate text-[11px] text-primary" aria-label="表示した理由">{reasons.join("・")}</p>
      )}

      <dl className="mt-1.5 grid grid-cols-3 gap-1.5 text-center tabular-nums">
        {[
          ["必要投資額", `${yutai.approxInvestment.toLocaleString("ja-JP")}円`],
          ["年間優待価値(試算)", value],
          ["優待利回り", rate.value],
        ].map(([label, v]) => (
          <div key={label} className="rounded-lg bg-muted/40 px-0.5 py-1">
            <dt className="text-[10px] text-muted-foreground">{label}</dt>
            <dd className="text-[13px] font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      {rate.notes.length > 0 && <p className="mt-0.5 text-[11px] leading-tight">利回り: {rate.notes.join("・")}</p>}
      {LIMITED_TERM[yutai.code] && <p className="mt-0.5 text-[11px] leading-tight">無料は期間限定で、毎年続くとは限りません</p>}
      <p className="text-right text-[10px] text-muted-foreground">株価: {formatPriceBasisDate(yutai)}</p>

      <p className="text-xs">
        権利確定月: {yutai.rightsMonths.map((m) => `${m}月`).join("・")}
        {hasHoldingCondition(yutai) && `／継続保有: ${yutai.holdingRequirement ?? "あり"}`}
      </p>

      <p className="mt-1 flex items-center gap-1.5 text-xs">
        <span className="min-w-0 font-medium">{yutai.name}</span>
        <span className="shrink-0 text-muted-foreground">({yutai.code})</span>
        <span className="shrink-0 rounded-md border border-border px-1 text-[10px] text-muted-foreground">
          {isVerifiedYutai(yutai) ? "✓ 検証済み" : "参考情報"}
        </span>
      </p>
      {open && (
        <div className="space-y-1 rounded-lg bg-muted/40 p-3 text-xs">
          <p>{yutai.description}</p>
          <p>必要株数: {yutai.minShares.toLocaleString("ja-JP")}株以上</p>
          {LIMITED_TERM[yutai.code] && <p>{LIMITED_TERM[yutai.code]}</p>}
          {yutai.brands.length > 0 && <p>関連する店・サービス: {yutai.brands.join("、")}</p>}
          <Link href={`/stocks/${yutai.code}`} className="inline-flex min-h-11 items-center text-primary underline">
            銘柄ページを開く
          </Link>
        </div>
      )}
    </div>
  );
}
