import Link from "next/link";
import { shopExclusions, type SwipeConditions } from "@/lib/swipe";
import { YUTAI_LIST } from "@/lib/yutai-data";

/** 選んだ店の銘柄が条件で外れたとき、店ごとに理由を示す */
export function ShopExclusions({ conditions, seen }: { conditions: SwipeConditions; seen: ReadonlySet<string> }) {
  const rows = shopExclusions(YUTAI_LIST, conditions, seen);
  if (rows.length === 0) return null;
  return (
    <ul className="space-y-1 rounded-lg bg-muted/40 p-3 text-xs" aria-label="選んだ店が対象外の理由">
      {rows.map((r) => (
        <li key={`${r.shop}-${r.code}`}>
          {r.shop}: {r.reasons.join("うえ、")}ため対象外{" "}
          <Link href={`/stocks/${r.code}`} className="text-primary underline">{r.name}を見る</Link>
        </li>
      ))}
    </ul>
  );
}
