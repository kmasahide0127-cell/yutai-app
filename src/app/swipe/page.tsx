import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { SwipeView } from "@/components/swipe/SwipeView";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "カードで仕分ける株主優待",
  description:
    "よく行く店や予算、利回りの下限を選び、株主優待の候補をカードで1枚ずつ「気になる」「見送り」に仕分けます。気になる優待はブラウザ内に保存して後から見返せます。",
  path: "/swipe",
});

// このページには広告を置かない(スワイプ中の誤タップを防ぐため)
export default function SwipePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader />
      <div className="mx-auto max-w-md space-y-4 px-4 py-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold">カードで仕分ける</h1>
          <p className="text-sm text-muted-foreground">
            条件を選ぶと、優待の候補が1枚ずつ出ます。右にスワイプで「気になる」、左で「見送り」(ボタンや左右の矢印キーでも操作できます)。「気になる」にした優待は「お気に入り」で見返せます。
          </p>
        </header>
        <SwipeView />
      </div>
    </div>
  );
}
