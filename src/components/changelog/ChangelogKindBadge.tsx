import type { ChangelogKind } from "@/lib/changelog-data";
import { cn } from "@/lib/utils";

// 更新履歴ページとトップの「最近の優待変更・廃止」で同じ色分けにするため共通化
const KIND_STYLE: Record<ChangelogKind, string> = {
  新設: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  変更: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  廃止: "bg-muted text-muted-foreground",
  上場廃止: "bg-muted text-muted-foreground",
  掲載停止: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  修正: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  追加: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};

export function ChangelogKindBadge({ kind }: { kind: ChangelogKind }) {
  return <span className={cn("shrink-0 rounded-md px-2 py-0.5 text-xs font-medium", KIND_STYLE[kind])}>{kind}</span>;
}
