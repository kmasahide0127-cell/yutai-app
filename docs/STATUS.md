# STATUS(30行以内。作業の区切りで更新)

更新: 2026-12-25
## コミットとデプロイ
- #47〜#51 はマージ済み・本番反映済み。main へのマージは即本番公開(yutai-match-git)
- feat/swipe-cards(/swipe とお気に入り)は PR 作成済み・未マージ・未デプロイ。実機確認待ち
- 定期更新: GitHub Actions は手動で無効化中。Muse の週次PRは土曜21時台(実行場所は不明)
## 決定事項
- "ir" は公式本文で 内容・最低株数と区分・権利確定月・継続保有条件・上場状況 を確認した銘柄だけ。年間価値は判定に含めない
- 必要投資額が2倍以上/半分以下になる変更は、確認済みの分割(`confirmed_splits.json`)か最低株数の訂正(`confirmed_corrections.json`、値の完全一致)がなければ CI で失敗
- 年間価値を金額にできない銘柄は `annualValueUnavailable`(画面は「算出不可」)。7860・2353 が該当
- 確認記録は .scratch/verify-progress.json(327件: 済281・不一致修正4・未確認42)
- `satori` は 0.33 系に固定し、`fflate` だけ 0.7.5 に overrides(0.33.5 は 0.7.3 固定で脆弱。0.67 系は OG 画像の文字配置が変わるため不採用)

## 未解決
- /swipe: iPhone 実機の確認。終了予定(7522・3608・8331・1333)は結果が出たら見直す(7522 は TOB 期間が12/28まで)
- Python の間接依存 soupsieve 2.10(beautifulsoup4 経由)に3件。修正版は 3.0.2 / 4.0.0 のメジャー更新のため未対応。公開サイトには含まれない
- 9731: 12/29以降に対応(分割後の条件と終値を確認し、登録を外す)
- GitHub の設定で Actions の PR 作成が不許可(開示チェックを再開するにはワークフローの有効化が必要)
- yfinance はブラウザを装う(手動実行時)。扱いは要判断
- 同じ株数の分割(3490型)は、反映後にもう一度割る書き換えを CI で区別できない
- 未確認42件(403のサイトは迂回していない)
- 外部リンク: nikkei.com 5件・aeon-kyushu.info が502、takashimaya.co.jp・stgmw.rakuten-sec.co.jp がタイムアウト
- お気に入り = 旧「候補」(yutai-my v2)。見送りは診断の「興味なし」と別
- /swipe の見出し・場面・種類は `swipe-cards.ts`、終了予定・期間限定(4755)は `swipe-status.ts`。優待内容を更新したら合わせて直す。割引券・割引率の利回りは参考値

## 注意
- 作業は ~/dev-work/yutai-app。iCloud 側コピーは編集しない(iCloud の CLAUDE.md の手動デプロイ手順は古い)
- google-adsense-account の meta は main のコードに無い(確認方法は要確認)
- 未マージの別作業: `feat/site-improvement`、`restore-from-icloud`
