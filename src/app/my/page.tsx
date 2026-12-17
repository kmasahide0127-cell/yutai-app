import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { MyYutaiView } from "@/components/my/MyYutaiView";
import { buildPageMetadata } from "@/lib/seo";

// 個人の保有・候補を表示するページ。中身はブラウザ内のデータだけで作るため検索結果には出さない
export const metadata: Metadata = buildPageMetadata({
  title: "マイ優待(保有中・候補・権利付最終日)",
  description:
    "保有中・候補にした株主優待を、年間カレンダーと近い権利付最終日で確認できます。データはブラウザ内にだけ保存され、JSONで書き出し・読み込みができます。",
  path: "/my",
  noindex: true,
});

export default function MyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <MyYutaiView />
    </div>
  );
}
