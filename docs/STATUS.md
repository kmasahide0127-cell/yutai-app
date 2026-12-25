# STATUS(30行以内。作業の区切りで更新)

更新: 2026-12-24

## コミットとデプロイ
- PR #47 `chore/data-refresh-2026-12-24`(値と更新履歴)、PR #48 `fix/dates-and-text-2026-12-24`(#47取り込み済み。コード・文言・暦)。どちらも未マージ、本番未反映
- 順序は #47 → #48
- 検証済み: 本番126銘柄 → 両PR 209銘柄(実施中261)

## 決定事項
- "ir" は公式本文で 内容・最低株数と区分・権利確定月・継続保有条件・上場状況 を確認した銘柄だけ。年間価値は判定に含めない
- 全文の確認記録は .scratch/verify-progress.json(327件: 済211・不一致修正4・未確認112)

## 未解決
- **12/26(土)の週次株価更新**: 9104・3490 は 2027-01-01 の1→3分割前の株価 × 分割後の株数になり、投資額が約3倍に戻る
- 未確認112件: 数値不一致63・資料なし42・拒否5・到達不可2
- sourceUrl の release.tdnet.info 5件は公開期限(約31日)後に開けなくなる
- 2353 の年間価値4,000円は最低1,000株当時の試算(現在は500株)
- 株価取得の yfinance はブラウザを装う通信(curl_cffi)をする。「装わない」方針との扱いを要判断
- 外部リンク: nikkei.com 5件・aeon-kyushu.info が502、takashimaya.co.jp・stgmw.rakuten-sec.co.jp がタイムアウト

## 注意
- 作業は ~/dev-work/yutai-app。iCloud 側コピーは編集しない
- google-adsense-account の meta は main のコードに無い(確認方法は要確認)
- 未マージの別作業: `feat/site-improvement`、`restore-from-icloud`
