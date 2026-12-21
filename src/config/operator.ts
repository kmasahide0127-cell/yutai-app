// /about の「運営者プロフィール」欄。内容は運営者が決めて書く(自動で作らない)。
// 空の項目は表示しない。すべて空なら欄ごと表示しない。
export const OPERATOR_PROFILE = {
  // TODO(運営者): 運営者名またはハンドル名(例の形式: 「〇〇(ハンドル名)」)
  name: "",
  // TODO(運営者): 経歴(株主優待との関わり、仕事の分野など。公開してよい範囲で)
  career: "",
  // TODO(運営者): このサイトを作った目的
  purpose: "",
  // TODO(運営者): データの更新方針(更新の頻度、優待内容を確認する資料、誤りを見つけたときの扱いなど)
  updatePolicy: "",
};

export const OPERATOR_PROFILE_LABELS: Record<keyof typeof OPERATOR_PROFILE, string> = {
  name: "運営者",
  career: "経歴",
  purpose: "サイトを作った目的",
  updatePolicy: "データの更新方針",
};
