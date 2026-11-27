import Link from "next/link";
import { getRecentYutaiEvents } from "@/lib/changelog-data";
import { ChangelogKindBadge } from "@/components/changelog/ChangelogKindBadge";

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

/**
 * トップの「最近の優待変更・廃止」。更新履歴(/changelog)のうち、優待そのものの新設・変更・廃止・上場廃止を数件だけ出す。
 * 日付は「当サイトのデータに反映した日」(changelog-data.ts の date)。出来事そのものの日付は本文に書かれている。
 */
export function RecentYutaiEvents({ limit = 5 }: { limit?: number }) {
  const events = getRecentYutaiEvents(limit);
  if (events.length === 0) return null;

  return (
    <section aria-labelledby="recent-events-heading" className="space-y-3">
      <h2 id="recent-events-heading" className="text-base font-bold text-foreground">
        最近の優待変更・廃止
      </h2>
      <ul className="space-y-2">
        {events.map((e, i) => (
          <li key={`${e.code}-${e.kind}-${i}`} className="space-y-1 rounded-lg border border-border bg-card p-3">
            <div className="flex flex-wrap items-center gap-2">
              <ChangelogKindBadge kind={e.kind} />
              {e.hasPage ? (
                <Link prefetch={false} href={`/stocks/${e.code}`} className="text-sm font-medium underline">
                  {e.name}
                </Link>
              ) : (
                <span className="text-sm font-medium">{e.name}</span>
              )}
              <span className="text-xs text-muted-foreground">{formatDate(e.date)} 反映</span>
            </div>
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{e.detail}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs">
        <Link href="/changelog" className="text-primary underline">
          更新履歴をすべて見る →
        </Link>
      </p>
    </section>
  );
}
