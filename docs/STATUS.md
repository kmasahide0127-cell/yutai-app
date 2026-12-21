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

## 次の一手
1. 下書き記事を運営者が確認 → 問題なければ ARTICLES に移して公開
2. 本文300字未満で index 対象の /onboarding の扱い(静的説明文を足すか noindex)を決める
3. 運営者メモを書き、マージ後に AdSense の再審査を申請する

## 注意
- iCloud 側の作業コピー(Dev/yutai-app)は git なし・データ290件で古い。作業は ~/dev-work/yutai-app で行う
- `google-adsense-account` の meta は main のコードに無い(AdSense 側の確認方法を要確認)
- 更新履歴のパイロット(7846)は 2026-11-11 と 11-12 の記録で株数区分の書き方が食い違う(記事では使っていない)
