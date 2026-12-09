# STATUS(30行以内。作業の区切りで更新。次の会話はまずここを読む)

更新: 2026-12-02

## 現状
- 本番は Cloudflare Pages(プロジェクト `yutai-match`、yutai-match.com、2026-11-26〜)。Vercel は旧ホスト(main への push で Vercel にもデプロイされる。DNS を戻せばロールバック可)
- 本番(Pages, branch=main): main の `4278762` の想定(未確認)
- 作業ブランチ `feat/site-improvement`: ガイド4本・「運営者の実践」ページ(下書き)・銘柄ページの「使い方の具体像」・トップの追加・トークン節約の設定(2026-12-02、`.claude/settings.json` の Read 除外、CLAUDE.md の整理、詳細は `docs/project-guide.md` へ)。未マージ

## 決定事項
- 本番デプロイ・DNS・ドメインの変更は利用者に確認してから行う
- `feat/ga4-analytics` は main に入れない(GA 導入は利用者が別途判断)

## 未完了
- `feat/site-improvement` の main へのマージ(内容の確認待ち)
- MCP サーバーの整理(未使用のものを無効化するか)は利用者の指示待ち

## 次の一手
1. feat/site-improvement を確認して main にマージするか決める
2. マージ後、`npm run build:pages` → Pages へデプロイ(利用者に確認してから)

## 復旧ブランチ（2026-12-09）
- リモート: https://github.com/kmasahide0127-cell/yutai-app.git
- main の最新コミット: `3ca07c6`（復旧ブランチの基点）
- 復旧ブランチ: `restore-from-icloud`（iCloud 側にだけあった内容を main の上に載せたもの）。**main に未マージ。取り込むと本番に自動デプロイされる**
- 要確認: 1 件（一覧は ~/dev-work/review-needed.md。反映していない） — docs/STATUS.md・project-guide.md・.claude/settings.json を追加。out/・.scratch/ は生成物・作業用のため除外
