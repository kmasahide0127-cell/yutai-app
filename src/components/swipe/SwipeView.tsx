"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ShopExclusions } from "@/components/swipe/ShopExclusions";
import { SwipeCard } from "@/components/swipe/SwipeCard";
import { SwipeSetup } from "@/components/swipe/SwipeSetup";
import { canSave } from "@/lib/safe-storage";
import {
  annualYield,
  applySkipReason,
  buildDeck,
  conditionsFromOnboarding,
  DEFAULT_CONDITIONS,
  matchInfo,
  startSession,
  swipe,
  undo,
  type SkipReason,
  type SwipeAction,
  type SwipeConditions,
  type SwipeSession,
} from "@/lib/swipe";
import { YUTAI_LIST } from "@/lib/yutai-data";
import { useDismissedStore } from "@/store/dismissed-store";
import { useMyYutaiStore } from "@/store/my-yutai-store";
import { useOnboardingStore } from "@/store/onboarding-store";
import { useSwipeStore } from "@/store/swipe-store";

/** すでに仕分けた(お気に入り・見送り・興味なし)銘柄と保有中の銘柄は出さない。操作の時点の最新値を読む */
function seenCodes(): Set<string> {
  const { held, watch, skipped } = useMyYutaiStore.getState();
  return new Set([...held, ...watch, ...skipped, ...useDismissedStore.getState().dismissedCodes]);
}

const btn = "inline-flex min-h-12 items-center justify-center rounded-lg border border-border px-3 text-sm hover:bg-muted/50 disabled:opacity-40";

const reasonBtn = "h-10 rounded-full border border-border px-2.5";

function Disclaimer() {
  return (
    <p className="text-[11px] text-muted-foreground">
      表示は参考情報です。投資判断はご自身の責任でお願いします(<Link href="/terms" className="underline">利用規約</Link>)。
    </p>
  );
}

export function SwipeView() {
  const [mounted, setMounted] = useState(false);
  const [savable, setSavable] = useState(true);
  useEffect(() => {
    setSavable(canSave());
    setMounted(true);
  }, []);
  const [conditions, setConditions] = useState<SwipeConditions | null>(null);
  const [session, setSession] = useState<SwipeSession | null>(null);
  const [askReason, setAskReason] = useState(false);
  const [announce, setAnnounce] = useState("");

  const card = session?.queue[0];

  const start = (c: SwipeConditions) => {
    useSwipeStore.getState().save(c);
    setConditions(c);
    setSession(startSession(buildDeck(YUTAI_LIST, c, seenCodes())));
    setAskReason(false);
    setAnnounce("");
    window.scrollTo(0, 0);
  };

  const act = useCallback(
    (action: SwipeAction) => {
      const top = session?.queue[0];
      if (!session || !top) return;
      // 1件ずつ、操作した時点で保存する
      const store = useMyYutaiStore.getState();
      if (action === "like") store.addWatch([top.code]);
      else store.skip(top.code);
      setSession(swipe(session, action));
      setAskReason(action === "skip");
      setAnnounce(`${top.name}を${action === "like" ? "気になるに保存しました" : "見送りにしました"}`);
    },
    [session]
  );

  const back = () => {
    const last = session?.history[session.history.length - 1];
    if (!session || !last) return;
    const store = useMyYutaiStore.getState();
    if (last.action === "like") store.removeWatch(last.card.code);
    else store.unskip(last.card.code);
    setSession(undo(session));
    setAskReason(false);
    setAnnounce(`${last.card.name}の仕分けを取り消しました`);
  };

  const reason = (r: SkipReason) => {
    if (!session) return;
    setSession(applySkipReason(session, r));
    setAskReason(false);
    setAnnounce("残りのカードに反映しました");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input,select,textarea")) return;
      if (e.key === "ArrowRight") act("like");
      else if (e.key === "ArrowLeft") act("skip");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act]);

  const initial = useMemo(() => {
    if (!mounted) return null;
    const saved = useSwipeStore.getState().conditions;
    return conditions ?? (saved ? { ...DEFAULT_CONDITIONS, ...saved } : conditionsFromOnboarding(useOnboardingStore.getState()));
  }, [mounted, conditions]);

  if (!initial) return <p className="text-sm text-muted-foreground">読み込み中…</p>;

  const warning = !savable && (
    <p role="alert" className="rounded-md border border-border bg-muted px-3 py-2 text-xs">この端末では保存できません(仕分けはこの画面を閉じるまで有効です)</p>
  );
  const last = session?.history[session.history.length - 1];
  const live = <p className="sr-only" role="status" aria-live="polite">{announce}</p>;

  if (!session || !conditions) {
    return (
      <div className="space-y-4">
        {warning}
        <SwipeSetup initial={initial} seen={seenCodes()} onStart={start} />
        <Disclaimer />
      </div>
    );
  }

  if (!card) {
    const remaining = buildDeck(YUTAI_LIST, conditions, seenCodes()).length;
    return (
      <div className="space-y-4">
        {live}
        {warning}
        <h2 className="text-lg font-bold">今回「気になる」にした優待({session.liked.length}件)</h2>
        {session.liked.length === 0 ? (
          <p className="text-sm text-muted-foreground">今回はありませんでした。</p>
        ) : (
          <ul className="space-y-2">
            {session.liked.map((y) => (
              <li key={y.code} className="rounded-lg border border-border bg-card p-3">
                <Link href={`/stocks/${y.code}`} className="text-sm font-medium underline-offset-2 hover:underline">
                  {y.name} <span className="text-xs text-muted-foreground">({y.code})</span>
                </Link>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{y.description}</p>
              </li>
            ))}
          </ul>
        )}
        <ShopExclusions conditions={conditions} seen={seenCodes()} />
        <div className="grid gap-2">
          <Link href="/my" className={btn}>お気に入りを見る</Link>
          <button type="button" className={btn} disabled={remaining === 0} onClick={() => start(conditions)}>
            {remaining === 0 ? "この条件の残りはありません" : `続けて${remaining}枚見る`}
          </button>
          <button type="button" className={btn} onClick={() => setSession(null)}>条件を変える</button>
          {last && <button type="button" className={btn} onClick={back}>1枚戻す</button>}
        </div>
        <Disclaimer />
      </div>
    );
  }

  return (
    // ページを縦にスクロールしなくても仕分けられるよう、ヘッダー(65px)の下を1画面として使う
    <div className="fixed inset-x-0 bottom-0 top-[calc(65px+env(safe-area-inset-top))] z-30 overflow-hidden bg-background">
      <div className="mx-auto flex h-full max-w-md flex-col gap-1 px-3 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        {live}
        {warning}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="tabular-nums">残り{session.queue.length}枚</span>
          <button type="button" className="min-h-8 underline" onClick={() => setSession(null)}>条件を変える</button>
        </div>
        <SwipeCard key={card.code} yutai={card} reasons={matchInfo(card, conditions).reasons} onSwipe={act} />
        <div className="flex h-10 shrink-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs">
          {askReason && last && (
            <>
              <span className="text-muted-foreground">理由(任意):</span>
              <button type="button" className={reasonBtn} onClick={() => reason("unused")}>使わない</button>
              <button type="button" className={reasonBtn} onClick={() => reason("expensive")}>金額が高い</button>
              {annualYield(last.card) !== null && (
                <button type="button" className={reasonBtn} onClick={() => reason("low-yield")}>利回りが低い</button>
              )}
            </>
          )}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] gap-2">
          <button type="button" className={btn} onClick={() => act("skip")}>← 見送り</button>
          <button type="button" className={btn} disabled={!last} onClick={back}>1枚戻す</button>
          <button type="button" className={`${btn} border-primary bg-primary/10 font-bold text-primary`} onClick={() => act("like")}>気になる →</button>
        </div>
        <Disclaimer />
      </div>
    </div>
  );
}
