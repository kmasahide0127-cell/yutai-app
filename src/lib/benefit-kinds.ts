// 優待の種類(説明文のキーワードによる概算分類)。パンくずなど軽い画面から使えるよう、データを読まない別ファイルに置く
export type BenefitKind = { key: string; label: string; test: RegExp };

// 先に当てはまったものを1つ採用する(1銘柄=1分類)。説明文に語があるかだけで判定する概算。
export const BENEFIT_KINDS: BenefitKind[] = [
  { key: "giftcard", label: "QUOカード・ギフトカード・電子マネーなど", test: /QUO|クオ|JCB|VJA|Visa|電子マネー|ギフトカード|ギフト券|商品券|図書カード|PayPay|デジタルギフト/i },
  { key: "ticket", label: "自社の食事券・買物券・優待券", test: /食事(優待)?券|優待券|買物券|ご優待券|利用券|サービス券/ },
  { key: "discount", label: "割引(カード・割引券・株主優待カード)", test: /割引|値引|%OFF|％OFF|優待カード/ },
  { key: "point", label: "ポイント", test: /ポイント|pt/ },
  { key: "goods", label: "自社商品・食品・カタログ", test: /自社商品|詰合せ|詰め合わせ|カタログ|お米|商品|セット/ },
  { key: "ride", label: "乗車券・施設利用券・招待券", test: /乗車|乗船|搭乗|入園|入館|招待|宿泊/ },
];

