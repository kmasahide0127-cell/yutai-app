"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMyYutaiStore } from "@/store/my-yutai-store";
import { useDismissedStore } from "@/store/dismissed-store";
import { YUTAI_LIST, hasActiveYutai } from "@/lib/yutai-data";
import { buildBackup, parseBackup } from "@/lib/my-yutai";
import { summarizeHoldings, upcomingDeadlines } from "@/lib/my-yutai-schedule";
import { formatYieldPercent } from "@/lib/yield-display";
import type { Yutai } from "@/lib/yutai-types";
import { formatPriceBasisDate } from "@/lib/yutai-helpers";

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;
const BY_CODE = new Map(YUTAI_LIST.map((y) => [y.code, y]));
const KNOWN = new Set(BY_CODE.keys());

function StockLine({ y, action }: { y: Yutai; action: React.ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3">
      <div className="min-w-0">
        <Link href={`/stocks/${y.code}`} className="text-sm font-medium underline-offset-2 hover:underline">
          {y.name} <span className="text-xs text-muted-foreground">({y.code})</span>
        </Link>
        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          {hasActiveYutai(y)
            ? `${y.annualValueUnavailable ? "年間価値は算出不可" : `年間 ${yen(y.annualValue)}`} / 利回り ${formatYieldPercent(y)} / 必要投資額 ${yen(y.approxInvestment)}(${formatPriceBasisDate(y)}) / ${y.rightsMonths.map((m) => `${m}月`).join("・")}確定`
            : "現在は優待を実施していません(廃止・上場廃止など)"}
        </p>
      </div>
      {action}
    </li>
  );
}

const btn = "inline-flex min-h-11 shrink-0 items-center rounded-md border border-border px-3 text-xs hover:bg-muted/50";

export function MyYutaiView() {
  // localStorage の内容はブラウザでしか読めないため、表示はマウント後に行う(サーバーHTMLとの食い違いを防ぐ)
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { held, watch, toggleHeld, toggleWatch, replaceAll } = useMyYutaiStore();
  const dismissed = useDismissedStore((s) => s.dismissedCodes);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const heldList = useMemo(() => held.map((c) => BY_CODE.get(c)).filter((y): y is Yutai => !!y), [held]);
  const watchList = useMemo(() => watch.map((c) => BY_CODE.get(c)).filter((y): y is Yutai => !!y), [watch]);
  const summary = useMemo(() => summarizeHoldings(heldList.filter(hasActiveYutai)), [heldList]);
  const deadlines = useMemo(() => upcomingDeadlines([...heldList, ...watchList]), [heldList, watchList]);

  // 見出しと説明はマウント前から出す(静的HTMLに含め、表示の遅れとレイアウトのずれを防ぐ)
  const intro = (
    <header className="space-y-1">
        <h1 className="text-2xl font-bold">マイ優待</h1>
        <p className="text-sm text-muted-foreground">
          保有中・候補にした銘柄を、年間カレンダーと近い権利付最終日で確認できます。データはこのブラウザ内にだけ保存され、サーバーには送られません。
        </p>
    </header>
  );

  if (!mounted) {
    return (
      <div className="mx-auto min-h-screen max-w-2xl space-y-8 px-4 py-6">
        {intro}
        <p className="text-sm text-muted-foreground">読み込み中…</p>
      </div>
    );
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(buildBackup({ held, watch, dismissed }), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `yutai-match-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMessage("バックアップを書き出しました。");
  };

  const importJson = async (file: File) => {
    const r = parseBackup(await file.text(), KNOWN);
    if (!r.ok) {
      setMessage(`読み込めませんでした: ${r.error}`);
      return;
    }
    replaceAll({ held: r.data.held, watch: r.data.watch });
    useDismissedStore.setState({ dismissedCodes: r.data.dismissed });
    setMessage(
      `読み込みました(保有中${r.data.held.length}件・候補${r.data.watch.length}件)。` +
        (r.skipped > 0 ? `掲載データにない銘柄${r.skipped}件は読み込んでいません。` : "")
    );
  };

  const empty = heldList.length === 0 && watchList.length === 0;

  return (
    <div className="mx-auto min-h-screen max-w-2xl space-y-8 px-4 py-6">
      {intro}

      {empty && (
        <section className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground space-y-2">
          <p>まだ銘柄が登録されていません。銘柄ページの「候補に保存」「保有中にする」から追加できます。</p>
          <p className="flex flex-wrap gap-2">
            <Link href="/onboarding" className={btn}>生活から診断する</Link>
            <Link href="/stocks" className={btn}>銘柄一覧から探す</Link>
          </p>
        </section>
      )}

      {deadlines.length > 0 && (
        <section aria-labelledby="deadline-heading" className="space-y-2">
          <h2 id="deadline-heading" className="text-base font-bold">60日以内の権利付最終日</h2>
          <ul className="space-y-1.5 text-sm">
            {deadlines.map((d) => (
              <li key={d.yutai.code} className="flex flex-wrap justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2">
                <Link href={`/stocks/${d.yutai.code}`} className="underline-offset-2 hover:underline">{d.yutai.name}</Link>
                <span className="tabular-nums text-muted-foreground">
                  {d.cumText}(あと{d.daysLeft}日・基準日 {d.recordLabel})
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            日付は東証の休業日を考慮した計算です。売買を急ぐ必要はありません。冷静に判断してください(情報提供のみ・投資判断はご自身の責任で)。
          </p>
        </section>
      )}

      {heldList.length > 0 && (
        <section aria-labelledby="held-heading" className="space-y-3">
          <h2 id="held-heading" className="text-base font-bold">保有中({heldList.length}銘柄)</h2>
          <p className="text-sm text-muted-foreground tabular-nums">
            年間優待価値の合計 {yen(summary.totalAnnualValue)}相当 / 必要投資額の合計 {yen(summary.totalInvestment)}(株価基準日時点の目安) / 権利確定月 {summary.coveredMonths}か月
          </p>
          <ol className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" aria-label="保有銘柄の権利確定月">
            {summary.months.map((list, i) => (
              <li key={i} className={`rounded-md border p-2 text-xs ${list.length ? "border-primary/40 bg-primary/5" : "border-border text-muted-foreground"}`}>
                <p className="font-bold">{i + 1}月</p>
                <p className="truncate">{list.length ? list.map((y) => y.name).join("、") : "なし"}</p>
              </li>
            ))}
          </ol>
          <ul className="space-y-2">
            {heldList.map((y) => (
              <StockLine key={y.code} y={y} action={<button type="button" className={btn} onClick={() => toggleHeld(y.code)}>保有から外す</button>} />
            ))}
          </ul>
        </section>
      )}

      {watchList.length > 0 && (
        <section aria-labelledby="watch-heading" className="space-y-3">
          <h2 id="watch-heading" className="text-base font-bold">候補({watchList.length}銘柄)</h2>
          <ul className="space-y-2">
            {watchList.map((y) => (
              <StockLine
                key={y.code}
                y={y}
                action={
                  <span className="flex flex-col gap-1">
                    <button type="button" className={btn} onClick={() => toggleHeld(y.code)}>保有中にする</button>
                    <button type="button" className={btn} onClick={() => toggleWatch(y.code)}>候補から外す</button>
                  </span>
                }
              />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="backup-heading" className="space-y-2 rounded-xl border border-border p-4">
        <h2 id="backup-heading" className="text-base font-bold">バックアップ・機種変更</h2>
        <p className="text-xs text-muted-foreground">
          保有中・候補・「興味なし」の一覧をJSONファイルに書き出し、別の端末やブラウザで読み込めます。読み込むと、この端末の内容は置き換わります。
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={exportJson}>JSONで書き出す</button>
          <button type="button" className={btn} onClick={() => fileRef.current?.click()}>JSONを読み込む</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importJson(f);
              e.target.value = "";
            }}
          />
        </div>
        {message && <p role="status" className="text-xs">{message}</p>}
      </section>
    </div>
  );
}
