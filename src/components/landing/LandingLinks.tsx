import Link from "next/link";
import { BUDGET_BANDS } from "@/lib/budget-bands";
import { BENEFIT_KINDS } from "@/lib/benefit-kinds";
import { BRAND_PAGE_SLUGS } from "@/lib/landing-slugs";

const KIND_SHORT: Record<string, string> = {
  giftcard: "QUOカード・金券", ticket: "食事券・買物券", discount: "割引券・優待カード",
  point: "ポイント", goods: "自社商品・食品", ride: "乗車券・施設利用券",
};

const chip = "inline-flex min-h-11 items-center rounded-md border border-border bg-card px-3 text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground";

/** 着地ページ(月別・予算帯・優待の種類・カレンダー・ブランド)への導線。トップと /stocks から使う */
export function LandingLinks({ calendarSlugs }: { calendarSlugs: string[] }) {
  const group = (title: string, items: Array<{ href: string; label: string }>) => (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((i) => (
          <li key={i.href}><Link prefetch={false} href={i.href} className={chip}>{i.label}</Link></li>
        ))}
      </ul>
    </div>
  );
  return (
    <section aria-labelledby="landing-links-heading" className="space-y-4">
      <h2 id="landing-links-heading" className="text-base font-bold">切り口から探す</h2>
      {group("権利確定月", Array.from({ length: 12 }, (_, i) => ({ href: `/months/${i + 1}`, label: `${i + 1}月` })))}
      {group("必要投資額", BUDGET_BANDS.filter((b) => b.key !== "over").map((b) => ({ href: `/budget/${b.key}`, label: b.label })))}
      {group("優待の種類", BENEFIT_KINDS.map((k) => ({ href: `/types/${k.key}`, label: KIND_SHORT[k.key] ?? k.label })))}
      {group("権利付最終日カレンダー", calendarSlugs.map((s) => ({ href: `/calendar/${s}`, label: `${s.slice(0, 4)}年${Number(s.slice(5))}月` })))}
      {group("ブランド", BRAND_PAGE_SLUGS.map((b) => ({ href: `/brands#${b.slug}`, label: b.brand })))}
    </section>
  );
}
