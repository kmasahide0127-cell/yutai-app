// /articles 配下の分析記事の一覧。一覧ページ・sitemap・トップ・記事末尾の関連記事で共有する。
//
// 記事の数値は src/lib/article-stats.ts がビルド時に掲載データ(YUTAI_LIST)から算出する。
// ここに書く title / description には件数や金額を入れない(データ更新で古くなるため)。

export type ArticleMeta = {
  slug: string;
  title: string;
  /** 一覧・メタ記述に使う要約(数値を含めない) */
  description: string;
  published: string;
  updated: string;
  /** 本文の出典。既定は掲載データの集計("data")。"changelog" は更新履歴の記録を紹介する記事 */
  source?: "data" | "changelog";
};

export const ARTICLES: ArticleMeta[] = [
  {
    slug: "yield-distribution",
    title: "株主優待の利回りはどのあたりに分布しているか — 掲載データの分布を見る",
    description: "優待の年間価値を必要投資額で割った利回りを、掲載銘柄全体で区間ごとに数え、中央値と四分位の幅から「典型的な水準」と「ばらつき」を確かめます。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "yield-by-expense",
    title: "出費カテゴリ別に見る優待の利回りと年間価値 — 14カテゴリの比較",
    description: "外食・日用品・通信費など当サイトの14の出費カテゴリごとに、対応する優待の数・年間価値の中央値・利回りの中央値・必要投資額の中央値を並べて比べます。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "investment-bands",
    title: "優待に必要な投資額の価格帯分布 — 10万円台から300万円超まで",
    description: "最低限の株数を買うのに必要な金額(必要投資額)を価格帯に分け、各帯の銘柄数・優待価値の中央値・利回りの中央値を整理します。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "minimum-shares",
    title: "必要株数の分布 — 100株で受け取れる優待はどのくらいあるか",
    description: "優待を受け取るのに必要な最低株数を100株・200株・500株・1,000株超に分け、割合を数えます。100株単位の銘柄が多いか、まとまった株数が必要な銘柄が多いかを確かめます。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "rights-months",
    title: "権利確定月ごとの優待の偏り — 3月と9月にどれだけ集中しているか",
    description: "掲載銘柄の権利確定月を月別に数え、3月・9月への集中度と、年2回以上の権利確定月を持つ銘柄の割合を示します。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "delivery-months",
    title: "優待が手元に届く月の分布 — 権利確定月から数か月後を概算する",
    description: "権利確定月に、到着までの月数(個別に記録した銘柄はその値、未記録は3か月)を足して、優待が届く月の分布を概算します。家計に入ってくる時期の偏りを見ます。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "holding-requirements",
    title: "継続保有条件のある優待の割合と傾向 — 条件の有無で価値はどう違うか",
    description: "「1年以上」など継続保有の条件がある優待の割合、条件の種類の内訳、条件の有無で優待価値と利回りの中央値がどう違うかを、掲載データから集計します。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "high-yield-traits",
    title: "利回りが高く表示される優待に共通する条件 — 数字の読み方の注意点",
    description: "利回り上位4分の1の優待と残りを比べ、継続保有条件・試算値・必要株数・確認状況の違いを数えます。高い数字の背景にある条件を確かめる材料にします。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "benefit-types",
    title: "優待の種類の構成 — 金券・食事券・割引・ポイント・自社商品の割合",
    description: "優待の内容を説明文のキーワードで6種類に分け、どの種類が多いかを数えます。金券型と自社サービス型で、使い道の自由度がどう違うかも整理します。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "abolished-and-changes",
    title: "優待の廃止・変更の記録を集計する — 掲載データに残る事実から",
    description: "優待制度の廃止・上場廃止として記録した銘柄の数、最後の権利確定年の内訳、更新履歴に記録した新設・変更・廃止の件数を、記録の範囲を明示して集計します。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "living-cost-coverage",
    title: "優待は生活費をどれだけ賄えるか — 月1万円の支出を仮定した試算",
    description: "出費カテゴリごとに、優待の年間価値の中央値が「月1万円(年12万円)」という仮の支出の何%に当たるかを計算し、優待で賄える範囲の大きさを確かめます。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
  {
    slug: "verification-status",
    title: "掲載データの確認状況 — 企業IRで確認した優待の割合と確認日の古さ",
    description: "企業IRで確認した銘柄・証券会社の情報で照合した銘柄・確認元が未記録の銘柄の割合、年間価値が試算の銘柄の割合、確認日の古さの分布を公開します。",
    published: "2026-12-10",
    updated: "2026-12-10",
  },
];

// 公開前の下書き。運営者が読んでから ARTICLES に移す。下書きの間は noindex・sitemap 非掲載・一覧/ナビ/関連記事に出さない
// (ARTICLES を使う箇所はすべて下書きを含まない。URLを直接開いたときだけ表示される)
export const DRAFT_ARTICLES: ArticleMeta[] = [
  {
    slug: "data-corrections",
    title: "優待データを確認して見つけた誤りの記録",
    description: "当サイトが掲載データを公式資料と照合して見つけた誤りのうち、型の違う7件について、何が誤りだったか・どう直したか・根拠を更新履歴の記録から紹介します。",
    published: "2026-12-21",
    updated: "2026-12-21",
    source: "changelog",
  },
  {
    slug: "reading-changes",
    title: "新設・変更・廃止された優待の見方 — 更新履歴の記録から",
    description: "当サイトの更新履歴に記録した優待の新設・変更・廃止・上場廃止を種類ごとに見ながら、知らせを読むときに確かめたい点(始まる時期・株式分割・最後の権利月)を整理します。",
    published: "2026-12-21",
    updated: "2026-12-21",
    source: "changelog",
  },
  {
    slug: "holding-first-receipt",
    title: "継続保有条件で初回受取が遅れる仕組み",
    description: "「1年以上保有」などの条件がある優待は、株主名簿への連続記録の回数で判定されます。当サイトの初回受取見込みの数え方に沿って、条件で受取時期がどれだけ変わるかを例で示します。",
    published: "2026-12-21",
    updated: "2026-12-21",
  },
];

export function isDraftArticle(slug: string): boolean {
  return DRAFT_ARTICLES.some((x) => x.slug === slug);
}

export function getArticle(slug: string): ArticleMeta {
  const a = ARTICLES.find((x) => x.slug === slug) ?? DRAFT_ARTICLES.find((x) => x.slug === slug);
  if (!a) throw new Error(`unknown article: ${slug}`);
  return a;
}
