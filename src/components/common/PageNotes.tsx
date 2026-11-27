import type { ReactNode } from "react";

/**
 * ページ末尾にまとめて置く注意書きのブロック。
 *
 * なぜ: 「試算」「概算」「推奨ではない」といった注意を各セクションの直下に毎回書くと、
 * 本文が注意書きの繰り返しで読みにくくなる。正確性に必要な注意は消さずにここへ集め、
 * 本文からは id="page-notes" へのリンクや短い「(試算)」表記だけで参照する。
 */
export function PageNotes({ items, heading = "このページの情報について" }: { items: ReactNode[]; heading?: string }) {
  return (
    <section
      id="page-notes"
      className="scroll-mt-20 rounded-lg border border-border bg-muted/30 p-4 text-xs text-muted-foreground"
      aria-labelledby="page-notes-heading"
    >
      <h2 id="page-notes-heading" className="mb-2 text-sm font-bold text-foreground">
        {heading}
      </h2>
      <ul className="list-disc space-y-1.5 pl-4 leading-relaxed">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
