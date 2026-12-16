# STATUS(30行以内。作業の区切りで更新)

更新: 2026-12-10

## 現状
- 本番は Cloudflare Pages(yutai-match.com)。main への取り込みで自動デプロイされる想定
- PR #27 `feat/articles`: データ分析記事12本(/articles)・About の編集方針・導線・広告タグの整理(銘柄ページ含む)。**マージ待ち(マージはしない)**
- 記事の数値は src/lib/article-stats.ts がビルド時に YUTAI_LIST から計算する。本文に数値を直書きしない
- フェーズ1 信頼性: PR は下記。family を3銘柄に限定・利回り0%表示を修正・権利付最終日を東証休業日対応(data/jpx-holidays.json)
- フェーズ2 探す導線: 一覧の並べ替え・絞り込み、トップ再構成、診断の予算ボタン、銘柄ページ強化、共通ヘッダー/パンくず/フッター(PR は下記。フェーズ1の上に積んでいる)
- 注意: トップの月別棒グラフは /months/N へリンクするが、ページはフェーズ3で作成(それまで404)
- フェーズ3 着地ページ: /months(12)・/budget(5)・/types(6)・/calendar(6)・/brands(10)=39ページ、/feed.xml、sitemap追加。カレンダーはビルド時点から6か月(週次ビルドで更新)
- フェーズ4 技術面: OGP画像をビルド前にSatoriで生成(public/og/、gitignore。337枚・約22秒)、meta keywords削除、SearchAction、a11y(スキップリンク・aria-current・フォーカス)、yutai-data の型/関数分離、sitemap lastmod=データ更新日
- PR: #28(P0) #29(P1) #30(P2) #31(P3) #32(P4) #33(P5)。P1〜P4 は前のPRの上に積んだ段階PR(順にマージ)。P5 は有効化後にマージ
- フェーズ6 再訪の理由: /my(保有中・候補・60日以内の権利付最終日・JSONバックアップ)、銘柄ページに保存ボタン、診断結果の保有をlocalStorageに保持、トップに次の権利付最終日・最近の変更、404改善、ヘッダーをlg以上で横並び

## 次の一手
1. PR #27 の CI を確認してマージ
2. マージ後、本番で ads.txt・/articles・sitemap を確認してから AdSense の再審査を申請する

## 注意
- iCloud 側の作業コピー(Dev/yutai-app)は git なし・データ290件で古い。作業は ~/dev-work/yutai-app で行う
- `google-adsense-account` の meta は main のコードに無い(AdSense 側の確認方法を要確認)
- 未マージの別作業: `feat/site-improvement`(ガイド追加・運営者の実践・トークン節約設定)、`restore-from-icloud`
