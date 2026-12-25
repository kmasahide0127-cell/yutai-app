import Link from "next/link";
import { DATA_LAST_UPDATED, MAIN_PRICE_DATE_LABEL } from "@/lib/yutai-data";

// 全ページ共通のフッター。ルートレイアウトに置き、どのページからも
// 運営情報(このサイトについて・お問い合わせ)と規約類(利用規約・プライバシーポリシー)、
// 解説コンテンツ(算出方法・更新履歴)へ辿れるようにする。
// 以前はトップと診断結果ページにだけ個別のフッターがあり、銘柄ページ・カテゴリページからは辿れなかった。
const FOOTER_GROUPS = [
  {
    title: "探す",
    links: [
      { href: "/onboarding", label: "生活から診断" },
      { href: "/swipe", label: "カードで仕分ける" },
      { href: "/expense", label: "出費カテゴリ" },
      { href: "/search", label: "商品名で探す" },
      { href: "/experiences", label: "体験から探す" },
      { href: "/stocks", label: "銘柄一覧" },
      { href: "/my", label: "お気に入り・保有中" },
      { href: "/model-cases", label: "診断のモデルケース" },
      { href: "/lifestyle", label: "ブランド・タグから診断" },
    ],
  },
  {
    title: "読む",
    links: [
      { href: "/articles", label: "データ分析記事" },
      { href: "/guide", label: "ガイド" },
      { href: "/method", label: "算出方法" },
      { href: "/changelog", label: "更新履歴" },
    ],
  },
  {
    title: "サイト情報",
    links: [
      { href: "/about", label: "このサイトについて" },
      { href: "/contact", label: "お問い合わせ" },
      { href: "/terms", label: "利用規約" },
      { href: "/privacy", label: "プライバシーポリシー" },
    ],
  },
] as const;

function formatJapaneseDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-8 max-w-2xl space-y-3 border-t border-border px-4 pt-6 pb-8 text-center text-xs text-muted-foreground">
      <p className="leading-relaxed">
        本サービスは情報提供を目的としており、投資判断はご自身の責任でお願いします。ご利用にあたっては
        <Link href="/terms" className="underline">利用規約</Link>をご確認ください。
      </p>
      <nav aria-label="フッターナビゲーション" className="grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
        {FOOTER_GROUPS.map(({ title, links }) => (
          <div key={title}>
            <p className="mb-1 font-medium text-foreground">{title}</p>
            <ul className="space-y-1">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link prefetch={false} href={href} className="inline-block py-1 hover:underline">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p>必要投資額・利回りの株価は表示した日付の終値(多くの銘柄は{MAIN_PRICE_DATE_LABEL})で、最新とは限りません。</p>
      <p>© {new Date().getFullYear()} 優待マッチ | データ取得日: {formatJapaneseDate(DATA_LAST_UPDATED)}</p>
    </footer>
  );
}
