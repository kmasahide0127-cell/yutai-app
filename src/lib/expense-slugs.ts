// 出費カテゴリ名 ↔ URLスラッグ(軽い画面からも使えるよう、データを読まない別ファイルに置く)
export const EXPENSE_SLUGS = {
  "外食・カフェ": "eating-out",
  "自炊・食材": "groceries",
  "コンビニ・お菓子": "convenience",
  "日用品・ドラッグストア": "daily-goods",
  "衣服・ファッション": "fashion",
  "美容・スキンケア": "beauty",
  "通信費": "telecom",
  "車関連費(ガソリン・駐車場・整備)": "car",
  "交通・旅行": "travel",
  "エンタメ(映画・テーマパーク)": "entertainment",
  "健康・スポーツ": "health",
  "子育て・教育": "family",
  "趣味・ガジェット": "hobby",
  "ネットショッピング": "online-shopping",
} as const;
