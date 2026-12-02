# 優待アプリ開発ガイド

会話の最初に `docs/STATUS.md`(現状・未完了・次の一手、30行以内)を読む。作業の区切りで STATUS.md を更新する。
背景・設計方針・コーディング規約の詳細は `docs/project-guide.md`、週次のデータ更新は `WEEKLY_MAINTENANCE.md`(必要なときだけ読む)。

## トークン節約の決まり(必ず守る)

- `src/lib/yutai-data.ts`(約290銘柄・約210KB)は**全体を Read しない**。銘柄の確認・編集は Grep で銘柄コードの行を探し、その周辺だけ Read(offset/limit)する。全件の集計はスクリプト(node/python)で行い、結果の要約だけ読む
- 他のファイルも、必要な箇所を Grep → 部分 Read。同じファイルを再度 Read しない(編集直後も読み直さず、結果を信用する)
- test / build / lint の出力は失敗した部分だけ表示する(`| tail` / `grep` で絞る)。成功時は件数だけ書く
- ブラウザ確認・スクリーンショットは利用者が頼んだときだけ、必要な画面に絞って行う
- 本番確認は curl で必要な項目だけ grep する。HTML 全体を出力しない
- 調査だけの作業に Agent(サブエージェント)を使わない
- 報告は10行以内。結論・数字・未解決点だけ。経緯は書かない
- 会話を要約・圧縮するときは、決定事項・未解決の不具合・コミット/デプロイ状態の3点だけ残す
- 読み取り不要なパス(node_modules, .next, out, ロックファイル, 画像, .scratch, .env* 等)は `.claude/settings.json` の deny で除外済み
- 一時ファイルは外付けSSD上の `.scratch/` に置き、終わったら消す。外付けSSDがなければ作業を始めずに知らせる

## プロジェクト概要

「生活逆引き型」の株主優待マッチング+管理アプリ。
ユーザーが普段使うブランド・サービスから出発して、生活に組み込める優待を提案する。
既存サービス(みんかぶ優待、株主優待倶楽部等)とは異なり、優待を起点ではなく生活を起点に設計する。

## 技術スタック

導入済みのものだけを書く。バージョンの正は package.json / scripts/requirements.txt。

### フロントエンド
- Next.js 15 (App Router、Turbopack でビルド) / React 19
- TypeScript (strict mode)
- Tailwind CSS v4
- shadcn/ui (Base UI ベース。`src/components/ui/` に button / card / checkbox / radio-group)
- Zustand + persist middleware (状態管理 + localStorage永続化)
- Lucide Icons (lucide-react)

### データ永続化(クライアントサイド完結)
- **localStorage**: Zustand persist で保存(オンボーディング入力、非表示にした項目など)
- サーバーサイドDBは使用しない(運用コストゼロ、プライバシー設計)

### 優待・株価データ
- 銘柄データは `src/lib/yutai-data.ts` の TypeScript 定数(`YUTAI_LIST`)としてリポジトリに含め、ビルド時に取り込む
- 商品名検索用のブランド辞書は `src/lib/brand-data.ts`
- 優待の「内容」は手動で照合・更新する(手順は WEEKLY_MAINTENANCE.md)

### データ処理(Pythonバッチ、`scripts/`)
- yfinance: 株価を取得して `yutai-data.ts` の投資額・利回りを更新(週次)
- やのしんTDnet WEB-API(標準ライブラリの urllib で取得): 優待関連の適時開示を検出して報告(週次)
- J-Quants API(jquants-api-client)/ pandas: 銘柄一覧・株価・財務の取得スクリプト(手動実行)
- GitHub Actions (`.github/workflows/weekly-data-update.yml`): 週次実行し、変更をPRとして作成

### テスト
- Vitest(`npm run test`、監視実行は `npm run test:watch`)
- テストは `src/lib/__tests__/` に置く。対象は `src/lib` の純粋ロジック(DOM を使うテストは未導入)

### インフラ
- Cloudflare Pages(2026-11-26 から本番。`npm run build:pages` → `npx wrangler@4 pages deploy out --project-name=yutai-match --branch=main`。本番デプロイ前に利用者に確認)
- Google AdSense(`src/components/common/AdSenseScript.tsx` / `AdUnit.tsx`、`public/ads.txt`)

### 未導入(必要になった時点で導入を検討)
- Recharts(グラフ)、Dexie.js / IndexedDB(大容量データ)、React Hook Form(フォーム)、Sentry(エラー監視)

## ファイル構成

- `src/app/`: ページ(App Router)
- `src/components/`: 共通コンポーネント
- `src/components/ui/`: shadcn/ui コンポーネント
- `src/config/`: サイト名・URLなどの設定
- `src/lib/`: ロジック、ユーティリティ、静的データ(yutai-data.ts / brand-data.ts など)
- `src/lib/__tests__/`: ユニットテスト
- `src/store/`: Zustandストア(+ persist設定)
- `src/types/`: TypeScript型定義
- `scripts/`: 外部データ収集バッチ(Python、GitHub Actions実行)と補助スクリプト
- `docs/`: 生成した下書きなどの資料、`STATUS.md`(現状)

## コーディング規約(要点。詳細は docs/project-guide.md)

- TypeScript strict、any 原則禁止(使うなら理由をコメント)、型は `src/types/` に集約、関数コンポーネント + Hooks
- スタイルは Tailwind のみ(別 CSS 禁止)、shadcn/ui を優先、ダークモード対応(`dark:`)
- ストア操作は "use client"、静的データは Server Components で取得
- コメントは why を日本語で。計算ロジックには式を残す。命名: camelCase / PascalCase / UPPER_SNAKE_CASE、ファイルは kebab-case
- コミット前に `npm run lint` / `npm run test` / `npm run build` を通す(出力は失敗部分だけ見る)

## 重要な制約

### 法的境界
- 「投資助言」と取られる文言は絶対に使わない
- ❌「買うべき」「売るべき」「目標株価」「絶対」「確実」
- ⭕「過去データではこういう傾向」「シミュレーション結果はこちら」「判断材料」
- 全機能は「情報提供」のスタンスを徹底
- 利用規約に「投資判断はユーザー自身の責任」を必ず明記

### データ取り扱い
- ユーザーデータ(保有銘柄、ウォッチリスト、生活情報、設定)はすべてクライアント側に保存
- サーバーにユーザーデータは送信しない(プライバシー設計)
- 機密情報を含むデータはコミットしない(.env.localで管理)
- データのエクスポート/インポート機能(JSON)で機種変更・バックアップに対応

### 認証
- ユーザー認証は不要
- 各端末で独立してデータを保持
- 端末間同期は明示的なエクスポート/インポートのみ

### 通知設計
- 通知は重要度フィルタを必ず設ける(通知疲れ対策)
- 「冷静に判断してください」のメッセージを必ず添える
- パニック売りを誘発する文言は避ける
- デフォルトは控えめ、ユーザーが望めば増やせる設計

