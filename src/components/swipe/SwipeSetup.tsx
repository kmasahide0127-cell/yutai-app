"use client";

import { useMemo, useState } from "react";
import { EXPENSE_CATEGORIES } from "@/lib/matching";
import { YUTAI_LIST } from "@/lib/yutai-data";
import {
  allShopNames,
  buildDeck,
  eligible,
  expenseOptions,
  experienceOptions,
  matchInfo,
  relaxations,
  shopOptions,
  DEFAULT_CONDITIONS,
  SWIPE_BUDGETS,
  YIELD_FLOORS,
  type SwipeConditions,
} from "@/lib/swipe";

const chip = (on: boolean) =>
  `inline-flex min-h-11 items-center rounded-full border px-3 text-xs ${
    on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted/50"
  }`;

const toggle = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function SwipeSetup({
  initial,
  seen,
  onStart,
}: {
  initial: SwipeConditions;
  seen: ReadonlySet<string>;
  onStart: (c: SwipeConditions) => void;
}) {
  const [c, setC] = useState(initial);
  const patch = (p: Partial<SwipeConditions>) => setC((prev) => ({ ...prev, ...p }));
  const shops = useMemo(() => shopOptions(YUTAI_LIST), []);
  const names = useMemo(() => allShopNames(YUTAI_LIST), []);
  const experiences = useMemo(() => experienceOptions(YUTAI_LIST), []);
  const expenses = useMemo(() => expenseOptions(YUTAI_LIST, EXPENSE_CATEGORIES), []);

  const targets = eligible(YUTAI_LIST, c, seen);
  const hasChoice = c.shops.length + c.experiences.length + c.expenses.length > 0;
  const matched = hasChoice ? targets.filter((y) => matchInfo(y, c).tier < 3).length : 0;

  return (
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">よく行く店(複数選択)</legend>
        <div className="flex flex-wrap gap-1.5">
          {[...new Set([...shops, ...c.shops])].map((s) => (
            <button key={s} type="button" aria-pressed={c.shops.includes(s)} className={chip(c.shops.includes(s))} onClick={() => patch({ shops: toggle(c.shops, s) })}>
              {s}
            </button>
          ))}
        </div>
        <input
          list="swipe-shops"
          aria-label="ほかの店・ブランドを追加"
          placeholder="ほかの店・ブランドを追加"
          className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-base"
          onChange={(e) => {
            const v = e.target.value;
            if (!names.includes(v)) return;
            if (!c.shops.includes(v)) patch({ shops: [...c.shops, v] });
            e.target.value = "";
          }}
        />
        <datalist id="swipe-shops">
          {names.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">よくすること(複数選択)</legend>
        <div className="flex flex-wrap gap-1.5">
          {experiences.map((t) => (
            <button key={t.tag} type="button" aria-pressed={c.experiences.includes(t.tag)} className={chip(c.experiences.includes(t.tag))} onClick={() => patch({ experiences: toggle(c.experiences, t.tag) })}>
              {t.label}
            </button>
          ))}
          {expenses.map((e) => (
            <button key={e} type="button" aria-pressed={c.expenses.includes(e)} className={chip(c.expenses.includes(e))} onClick={() => patch({ expenses: toggle(c.expenses, e) })}>
              {e}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">予算の上限(1銘柄の必要投資額)</legend>
        <div className="flex flex-wrap gap-1.5">
          {[...SWIPE_BUDGETS, { max: null, label: "指定なし" }].map((b) => (
            <button key={b.label} type="button" aria-pressed={c.maxInvestment === b.max} className={chip(c.maxInvestment === b.max)} onClick={() => patch({ maxInvestment: b.max })}>
              {b.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">優待利回りの下限</legend>
        <div className="flex flex-wrap gap-1.5">
          {YIELD_FLOORS.map((f) => (
            <button key={f} type="button" aria-pressed={c.minYield === f} className={chip(c.minYield === f)} onClick={() => patch({ minYield: f })}>
              {f === 0 ? "指定なし" : `${f}%以上`}
            </button>
          ))}
        </div>
        {c.minYield > 0 && (
          <label className="flex min-h-11 items-center gap-2 text-xs">
            <input type="checkbox" className="size-4" checked={c.includeHolding} onChange={(e) => patch({ includeHolding: e.target.checked })} />
            継続保有が条件の優待も見る(年換算しないため、利回りの下限は適用しません)
          </label>
        )}
      </fieldset>

      <div className="sticky bottom-0 -mx-4 space-y-2 border-t border-border bg-background px-4 py-3">
        <p className="text-sm tabular-nums" role="status">
          条件に合う候補 <strong>{targets.length}件</strong>
          {hasChoice && `(うち選んだ店・することに一致 ${matched}件)`}
        </p>
        {targets.length === 0 && (
          <ul className="space-y-1">
            {relaxations(YUTAI_LIST, c, seen).map((r) => (
              <li key={r.label}>
                <button type="button" className="min-h-11 text-left text-xs text-primary underline" onClick={() => patch(r.patch)}>
                  {r.label}と{r.count}件
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          disabled={targets.length === 0}
          className="min-h-12 w-full rounded-lg bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50"
          onClick={() => onStart(c)}
        >
          仕分けを始める(最大{buildDeck(YUTAI_LIST, c, seen).length}枚)
        </button>
        <button type="button" className="min-h-11 w-full text-xs text-muted-foreground underline" onClick={() => onStart(DEFAULT_CONDITIONS)}>
          質問を飛ばして始める(予算は指定なし・利回り1%以上)
        </button>
      </div>
    </div>
  );
}
