# STATUS(30行以内。作業の区切りで更新)

更新: 2026-12-25

## コミットとデプロイ
- PR #47 `chore/data-refresh-2026-12-24` → #48 `fix/dates-and-text-2026-12-24` → `fix/price-guard-and-sources-2026-12-25`(#48を土台)の順にマージする。すべて未マージ、本番未反映
- 株価更新の保護は main にマージするまで効かない。GitHub Actions は日曜21時(次回 12/27)、Muse の週次PRは土曜21時

## 決定事項
- "ir" は公式本文で 内容・最低株数と区分・権利確定月・継続保有条件・上場状況 を確認した銘柄だけ。年間価値は判定に含めない
- 株価更新は、前回比2倍以上/半分以下を `scripts/data/confirmed_splits.json`(適時開示で確認した分割)で説明できなければ更新しない
- 確認記録は .scratch/verify-progress.json(327件: 済281・不一致修正4・未確認42)

## 未解決
- 未確認42件(アクセス拒否(403)のサイトは迂回していない)
- 9731: 2027-01-01 の1→2分割後、QUOカードは200株以上。データは最低100株のまま(保護で株価更新を止め、一覧に出る)。権利落ち日 12/29 以降に要更新
- 7860: 公式の対象は100株以上だがデータは300株(割引開始の株数)
- 2353 の年間価値4,000円は最低1,000株当時の試算。割引率が公式に無く再計算できない
- yfinance はブラウザを装う通信(curl_cffi の impersonate="chrome")をする。扱いは要判断
- Python のテスト(scripts/tests)は CI で実行していない
- 外部リンク: nikkei.com 5件・aeon-kyushu.info が502、takashimaya.co.jp・stgmw.rakuten-sec.co.jp がタイムアウト

## 注意
- 作業は ~/dev-work/yutai-app。iCloud 側コピーは編集しない
- google-adsense-account の meta は main のコードに無い(確認方法は要確認)
- 未マージの別作業: `feat/site-improvement`、`restore-from-icloud`
