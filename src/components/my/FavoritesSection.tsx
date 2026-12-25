"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  buildFavoriteLink,
  favoriteRows,
  parseFavoriteHash,
  sortFavorites,
  FAVORITE_SORTS,
  type FavoriteRow,
  type FavoriteSort,
} from "@/lib/favorites";
import { canSave } from "@/lib/safe-storage";
import { hasHoldingCondition } from "@/lib/stock-list-filters";
import { yieldDisplay } from "@/lib/swipe";
import { ENDING_SOON, LIMITED_TERM } from "@/lib/swipe-status";
import { YUTAI_LIST } from "@/lib/yutai-data";
import { formatPriceBasisDate } from "@/lib/yutai-helpers";
import { useMyYutaiStore } from "@/store/my-yutai-store";

const BY_CODE = new Map(YUTAI_LIST.map((y) => [y.code, y]));
const KNOWN = new Set(BY_CODE.keys());
const btn = "inline-flex min-h-11 shrink-0 items-center rounded-md border border-border px-3 text-xs hover:bg-muted/50";

function Row({ row, onRemove }: { row: FavoriteRow; onRemove: () => void }) {
  const toggleHeld = useMyYutaiStore((s) => s.toggleHeld);
  const y = row.yutai;
  return (
    <li className="space-y-2 rounded-lg border border-border bg-card p-3">
      <p className="text-sm font-medium">
        {y ? (
          <Link href={`/stocks/${y.code}`} className="underline-offset-2 hover:underline">{y.name}</Link>
        ) : (
          "情報なし"
        )}{" "}
        <span className="text-xs text-muted-foreground">({row.code})</span>
        {row.status === "abolished" && <span className="ml-2 rounded-md bg-muted px-2 py-0.5 text-xs">廃止</span>}
        {row.status === "active" && ENDING_SOON[row.code] && <span className="ml-2 rounded-md bg-muted px-2 py-0.5 text-xs">終了予定</span>}
      </p>
      {y && row.status === "active" && (
        <>
          <p className="text-sm">{y.description}</p>
          {(ENDING_SOON[y.code] ?? LIMITED_TERM[y.code]) && <p className="text-xs">{ENDING_SOON[y.code] ?? LIMITED_TERM[y.code]}</p>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs tabular-nums">
            <dt className="text-muted-foreground">必要投資額</dt>
            <dd>{y.approxInvestment.toLocaleString("ja-JP")}円({formatPriceBasisDate(y)})</dd>
            <dt className="text-muted-foreground">優待利回り</dt>
            <dd>{[yieldDisplay(y).value, ...yieldDisplay(y).notes].join("・")}</dd>
            <dt className="text-muted-foreground">権利確定月</dt>
            <dd>{y.rightsMonths.map((m) => `${m}月`).join("・")}</dd>
            <dt className="text-muted-foreground">継続保有条件</dt>
            <dd>{hasHoldingCondition(y) ? (y.holdingRequirement ?? "あり") : "なし"}</dd>
          </dl>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {row.status === "active" && <button type="button" className={btn} onClick={() => toggleHeld(row.code)}>保有中にする</button>}
        <button type="button" className={btn} onClick={onRemove}>削除</button>
      </div>
    </li>
  );
}

/** /my の先頭: お気に入り一覧・保存用リンク・見送り */
export function FavoritesSection() {
  const { watch, addedAt, skipped, addWatch, removeWatch, restoreWatch, clearSkipped } = useMyYutaiStore();
  const [sort, setSort] = useState<FavoriteSort>("added");
  const [removed, setRemoved] = useState<{ code: string; addedAt?: string } | null>(null);
  const [incoming, setIncoming] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [savable, setSavable] = useState(true);

  useEffect(() => {
    setSavable(canSave());
    const read = () => setIncoming(parseFavoriteHash(window.location.hash, KNOWN));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const rows = sortFavorites(favoriteRows(watch, addedAt, BY_CODE), sort);

  const closeIncoming = () => {
    history.replaceState(null, "", window.location.pathname);
    setIncoming([]);
  };

  const share = async (copy: boolean) => {
    const url = buildFavoriteLink(window.location.origin, watch);
    setLink(url);
    try {
      if (copy) {
        await navigator.clipboard.writeText(url);
        setMessage("リンクをコピーしました。");
      } else {
        await navigator.share({ title: "優待マッチのお気に入り", url });
      }
    } catch {
      // 共有の取り消し・コピー不可の場合は、下の欄から手動でコピーできる
      setMessage(copy ? "コピーできませんでした。下の欄からコピーしてください。" : "");
    }
  };

  return (
    <section aria-labelledby="fav-heading" className="space-y-3">
      <h2 id="fav-heading" className="text-base font-bold">お気に入り({watch.length}銘柄)</h2>
      {!savable && <p role="alert" className="rounded-md bg-muted px-3 py-2 text-xs">この端末では保存できません</p>}

      {incoming.length > 0 && (
        <div className="space-y-2 rounded-xl border border-primary/40 bg-primary/5 p-3">
          <p className="text-sm">保存用リンクに{incoming.length}件の銘柄があります。今のお気に入りに追加しますか(今の内容は消えません)。</p>
          <div className="flex gap-2">
            <button
              type="button"
              className={btn}
              onClick={() => {
                addWatch(incoming);
                closeIncoming();
                setMessage("リンクの銘柄を追加しました(保有中の銘柄は除きます)。");
              }}
            >
              追加する
            </button>
            <button type="button" className={btn} onClick={closeIncoming}>追加しない</button>
          </div>
        </div>
      )}

      {removed && (
        <p role="status" className="flex flex-wrap items-center gap-2 text-xs">
          {BY_CODE.get(removed.code)?.name ?? removed.code}を削除しました
          <button
            type="button"
            className={btn}
            onClick={() => {
              restoreWatch(removed.code, removed.addedAt);
              setRemoved(null);
            }}
          >
            取り消す
          </button>
        </p>
      )}

      {watch.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          <p>まだお気に入りはありません。</p>
          <Link href="/swipe" className={btn}>カードで仕分ける</Link>
        </div>
      ) : (
        <>
          <label className="flex items-center gap-2 text-xs">
            並べ替え
            <select className="min-h-11 rounded-md border border-border bg-background px-2 text-base" value={sort} onChange={(e) => setSort(e.target.value as FavoriteSort)}>
              {FAVORITE_SORTS.map((o) => (
                <option key={o.key} value={o.key}>{o.label}</option>
              ))}
            </select>
          </label>
          <ul className="space-y-2">
            {rows.map((r) => (
              <Row
                key={r.code}
                row={r}
                onRemove={() => {
                  setRemoved({ code: r.code, addedAt: r.addedAt });
                  removeWatch(r.code);
                }}
              />
            ))}
          </ul>
          <div className="space-y-2 rounded-xl border border-border p-3">
            <p className="text-sm font-bold">保存用リンク</p>
            <p className="text-xs text-muted-foreground">端末やブラウザの設定により保存が消えることがあります。保存用リンクを控えておくと復元できます。</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => void share(true)}>リンクをコピー</button>
              {typeof navigator !== "undefined" && "share" in navigator && (
                <button type="button" className={btn} onClick={() => void share(false)}>端末の共有機能で送る</button>
              )}
            </div>
            {link && <input readOnly aria-label="保存用リンク" value={link} onFocus={(e) => e.target.select()} className="min-h-11 w-full rounded-md border border-border bg-background px-2 text-base" />}
          </div>
        </>
      )}
      {message && <p role="status" className="text-xs">{message}</p>}

      {skipped.length > 0 && (
        <details className="rounded-xl border border-border p-3">
          <summary className="min-h-11 cursor-pointer text-sm font-medium">見送り({skipped.length}銘柄)</summary>
          <ul className="space-y-1.5">
            {skipped.map((code) => (
              <li key={code} className="flex items-center justify-between gap-2 text-sm">
                {BY_CODE.has(code) ? <Link href={`/stocks/${code}`} className="underline-offset-2 hover:underline">{BY_CODE.get(code)!.name}</Link> : <span>情報なし({code})</span>}
                <button type="button" className={btn} onClick={() => addWatch([code])}>お気に入りに移す</button>
              </li>
            ))}
          </ul>
          <button type="button" className={`${btn} mt-3`} onClick={clearSkipped}>見送りを一括リセット</button>
        </details>
      )}
    </section>
  );
}
