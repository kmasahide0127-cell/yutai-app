import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { ProductSearchForm } from "@/components/search/ProductSearchForm";

export const metadata: Metadata = {
  title: "ページが見つかりません",
  robots: { index: false, follow: true },
};

// 廃止・URL変更などで辿り着いた人が、そこから探し直せるように主要な入口を並べる
const LINKS = [
  { href: "/stocks", label: "銘柄一覧(条件で絞り込み)" },
  { href: "/onboarding", label: "生活から診断" },
  { href: "/expense", label: "出費カテゴリから探す" },
  { href: "/changelog", label: "更新履歴(廃止・変更の記録)" },
] as const;

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <div className="mx-auto max-w-md space-y-6 px-4 py-10">
        <h1 className="text-2xl font-bold">ページが見つかりません</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          お探しのページは存在しないか、移動した可能性があります。銘柄名・商品名から探すか、下の入口から探し直してください。
          優待が廃止された銘柄は、更新履歴に記録しています。
        </p>
        <ProductSearchForm />
        <ul className="space-y-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex min-h-11 items-center rounded-lg border border-border bg-card px-4 text-sm hover:bg-muted/50">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
