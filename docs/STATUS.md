# STATUS(30行以内。作業の区切りで更新)

更新: 2026-12-21

## 現状
- 本番は Cloudflare Pages(yutai-match.com)。main への取り込みで自動デプロイされる想定
- フェーズ0〜6(PR #28・#36〜#39・#41)は main にマージ済み。フェーズ5(Cloudflare Web Analytics の追記)は未実施
- 記事の数値は src/lib/article-stats.ts がビルド時に YUTAI_LIST から計算する。本文に数値を直書きしない

## AdSense「Low value content」対策(ブランチ content/low-value-fix、PR作成済み・マージしない)
- ブランド個別ページ10件(全て10銘柄未満)を /brands の1ページに統合。旧URLは public/_redirects で /brands#slug へ301
- フッター・トップから /model-cases・/lifestyle への導線を外した(ページは noindex のまま残す)
- 下書き記事 /articles/data-corrections(noindex・sitemap/一覧/ナビ/関連記事に出さない)。公開は DRAFT_ARTICLES から ARTICLES へ移す
- 運営者メモ欄: src/lib/operator-notes.ts の OPERATOR_NOTES にパスをキーで書くと、月別・予算別・種類別ページに表示

## 銘柄ページの二層化(ブランチ content/editorial、#42 の上に積んだPR)
- 手書き解説 src/lib/editorials.ts(30銘柄、選定基準は docs/editorial-selection.md)。解説のある銘柄だけ index・sitemap、ほかは noindex,follow(表示は変えない)
- 下書き記事を追加: /articles/reading-changes・/articles/holding-first-receipt(DRAFT_ARTICLES)
- /about の運営者プロフィール欄: src/config/operator.ts(4項目すべて空=非表示。運営者が記入)

## 次の一手
0. 運営者プロフィール4項目を記入、解説30銘柄を確認、本番デプロイ(要確認)
1. 下書き記事3本を運営者が確認 → 問題なければ ARTICLES に移して公開
2. 本文300字未満で index 対象の /onboarding の扱い(静的説明文を足すか noindex)を決める
3. 運営者メモを書き、マージ後に AdSense の再審査を申請する

## 注意
- iCloud 側の作業コピー(Dev/yutai-app)は git なし・データ290件で古い。作業は ~/dev-work/yutai-app で行う
- `google-adsense-account` の meta は main のコードに無い(AdSense 側の確認方法を要確認)
- IDOM(7599)の説明文に、更新履歴で「確認できず削除」とした「2027年8月末基準で終了予定」が残っている
- 更新履歴のパイロット(7846)は 2026-11-11 と 11-12 の記録で株数区分の書き方が食い違う(記事では使っていない)
