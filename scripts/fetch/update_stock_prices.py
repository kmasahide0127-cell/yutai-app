"""src/lib/yutai-data.ts 内の全銘柄の現在株価を取得し、
approxInvestment・yieldPercent・priceUpdatedAt を更新するスクリプト。

J-Quants無料プランは84日遅延があり「現在の株価」取得には不向きなため、
ここでは yfinance を使う(CLAUDE.md記載のPythonバッチ方針に準拠)。

このスクリプトは「上場廃止」「証券コードの誤り」等の判断は行わない
(人間によるレビューが必要なため)。取得に失敗
した銘柄は変更せずそのまま残し、失敗一覧を出力するだけに留める。

重要: lastVerified(優待「内容」を一次情報で確認した日)は絶対に書き
換えない。株価の更新は内容の再検証を意味しないため、priceUpdatedAt
という別フィールドにのみ反映する。過去、この区別を怠ったために
「本日検証済み」であるかのような誤ったシグナルを与えてしまったことが
ある(2026-08-14、楽天グループ・KDDI等で発覚)。

株式分割・併合について(2026-11-11 の不具合を受けて追加):
  approxInvestment は「現在株価 × minShares」で計算するため、分割・併合の
  前後で minShares(優待に必要な株数)と株価の基準がずれると桁ごと誤る。
  - 株価だけ分割後・minShares は分割前のまま → 必要投資額が過小になる
  - minShares は分割後・株価は分割前のまま   → 必要投資額が過大になる
    (ほくほくFG: 分割後の2,500株 × 分割前株価8,592円 = 約2,148万円と表示)
  そこで yfinance の分割履歴を取得し、lastVerified(minShares を含む優待内容を
  確認した日)より後に分割・併合があった銘柄は株価を更新せず据え置き、
  PR本文で「要確認」として報告する。開示で minShares・対象株数を確認して
  lastVerified を更新すれば、次回から通常どおり更新される。
  また、株価は必ずこのスクリプトで取得した当日の値を使うこと。過去に取得した
  株価のファイル(scripts/output 配下の古いJSON等)から approxInvestment を
  再計算してはならない(2026-11-11 に8月時点のキャッシュで全銘柄を再計算し、
  分割済み銘柄の必要投資額を誤った)。

2倍・半分の保護(2026-12-25 追加、price_guard.py):
  必要投資額が前回の2倍以上・半分以下になる銘柄は、scripts/data/confirmed_splits.json
  に登録した適時開示の分割・併合で説明できない限り、投資額・利回り・priceUpdatedAt を
  更新せず一覧に出力する。

使用例:
    python -m fetch.update_stock_prices
"""

from __future__ import annotations

import re
import sys
from datetime import date
from pathlib import Path

import yfinance as yf

from fetch.price_guard import decide_investment, load_confirmed_splits

YUTAI_DATA_PATH = Path(__file__).parent.parent.parent / "src" / "lib" / "yutai-data.ts"

SUMMARY_PATH = Path(__file__).parent.parent / "output" / "price_update_summary.md"

# 通常の東証銘柄は ".T"。9942(ジョイフル)のみ福証上場のため ".F"。
EXCHANGE_SUFFIX_OVERRIDES: dict[str, str] = {
    "9942": ".F",
}

# 1回のリトライ間隔(秒)。Yahoo Finance側のレート制限対策。
RETRY_COUNT = 3
RETRY_SLEEP_SECONDS = 2

# 前回比でこの割合以上動いた場合はPR本文で注意喚起する(自動ブロックはしない)
LARGE_CHANGE_THRESHOLD = 0.2

# 1株あたり株価が前回からこの倍率以上(または逆数以下)に動いた場合、分割・併合が
# yfinance の分割履歴に未反映の可能性があるとして別枠で警告する。
# 通常の値動きで1週間に1.8倍/0.55倍はまれで、1:2以上の分割・併合はこの範囲を超えるため。
SPLIT_LIKE_RATIO = 1.8


# (分割・併合の効力日, 比率)。比率は「1株が何株になったか」(併合なら1未満)。
Split = tuple[date, float]


def fetch_price_and_splits(code: str) -> tuple[float | None, list[Split], date | None]:
    """(直近の終値, 分割履歴, 終値の日付) を返す。画面に「◯月◯日終値」と出すため日付も取る。"""
    import time
    from datetime import datetime, timedelta, timezone

    now = datetime.now(timezone(timedelta(hours=9)))

    suffix = EXCHANGE_SUFFIX_OVERRIDES.get(code, ".T")
    ticker = f"{code}{suffix}"
    for attempt in range(RETRY_COUNT):
        try:
            t = yf.Ticker(ticker)
            close = t.history(period="1mo", auto_adjust=False)["Close"].dropna()
            # 取引時間中の当日の値は終値ではないので除く
            if len(close) and close.index[-1].date() == now.date() and now.hour < 16:
                close = close.iloc[:-1]
            price = float(close.iloc[-1]) if len(close) else None
            if price and price > 0:
                splits: list[Split] = []
                try:
                    for ts, ratio in t.splits.items():
                        splits.append((ts.date(), float(ratio)))
                except Exception:
                    # 分割履歴だけ取れない場合は空扱い(株価の大幅変動の警告で補う)
                    pass
                return price, splits, close.index[-1].date()
        except Exception:
            pass
        if attempt < RETRY_COUNT - 1:
            time.sleep(RETRY_SLEEP_SECONDS)
    return None, [], None


def format_ratio(ratio: float) -> str:
    if ratio >= 1:
        return f"1株→{ratio:g}株の分割"
    return f"{1 / ratio:g}株→1株の併合"


def main() -> int:
    content = YUTAI_DATA_PATH.read_text(encoding="utf-8")
    lines = content.splitlines(keepends=True)

    today = date.today().isoformat()
    entry_re = re.compile(r'^\s*\{\s*id:')

    codes: list[str] = []
    for line in lines:
        if not entry_re.match(line):
            continue
        # priceAutoUpdate: false は yfinance で株価が取れない銘柄(名証単独上場など)。
        # 取得を試みると毎回「取得失敗」に混ざり、本当の上場廃止・コード変更を見落とすため対象から外す。
        if "priceAutoUpdate: false" in line:
            continue
        m = re.search(r'code: "([^"]+)"', line)
        if m:
            codes.append(m.group(1))
    unique_codes = list(dict.fromkeys(codes))

    print(f"{len(unique_codes)}銘柄の株価を取得します...", file=sys.stderr)
    prices: dict[str, float] = {}
    splits_by_code: dict[str, list[Split]] = {}
    close_dates: dict[str, date] = {}
    failed: list[str] = []
    for i, code in enumerate(unique_codes):
        price, splits, close_date = fetch_price_and_splits(code)
        if price is not None:
            close_dates[code] = close_date
            prices[code] = price
            splits_by_code[code] = splits
        else:
            failed.append(code)
        if (i + 1) % 25 == 0:
            print(f"  {i + 1}/{len(unique_codes)} 件処理済み", file=sys.stderr)

    updated_names: list[str] = []
    large_changes: list[str] = []
    split_pending: list[str] = []
    split_like: list[str] = []
    guarded: list[str] = []
    out_lines: list[str] = []
    confirmed_splits = load_confirmed_splits()

    for line in lines:
        if not entry_re.match(line):
            out_lines.append(line)
            continue

        m_code = re.search(r'code: "([^"]+)"', line)
        price = prices.get(m_code.group(1)) if m_code else None
        if price is None:
            out_lines.append(line)
            continue

        m_name = re.search(r'name: "([^"]+)"', line)
        m_shares = re.search(r"minShares: (\d+)", line)
        m_annual = re.search(r"annualValue: (\d+)", line)
        m_investment = re.search(r"approxInvestment: (\d+)", line)
        if not (m_name and m_shares and m_annual and m_investment):
            out_lines.append(line)
            continue

        min_shares = int(m_shares.group(1))
        annual_value = int(m_annual.group(1))
        old_investment = int(m_investment.group(1))
        label = f"{m_name.group(1)}({m_code.group(1)})"

        # lastVerified より後の分割・併合は minShares に未反映の可能性がある。
        # 誤った桁の必要投資額を出すより、確認されるまで前回値で据え置くほうが害が小さい。
        m_verified = re.search(r'lastVerified: "(\d{4}-\d{2}-\d{2})"', line)
        verified = date.fromisoformat(m_verified.group(1)) if m_verified else None
        unconfirmed = [
            (d, r) for d, r in splits_by_code.get(m_code.group(1), [])
            if verified is None or d > verified
        ]
        # 開示で確認済みの分割・併合は据え置きの対象から外す
        confirmed = confirmed_splits.get(m_code.group(1))
        if confirmed:
            unconfirmed = [(d, r) for d, r in unconfirmed if not confirmed.matches(d, r)]
        if unconfirmed:
            detail = "、".join(f"{d.isoformat()} {format_ratio(r)}" for d, r in unconfirmed)
            split_pending.append(
                f"{label}: {detail}(lastVerified {verified.isoformat() if verified else '未記録'})"
            )
            out_lines.append(line)
            continue

        new_investment, reason = decide_investment(
            price, min_shares, old_investment, confirmed, close_dates[m_code.group(1)]
        )
        if new_investment is None:
            guarded.append(f"{label}: {reason}")
            out_lines.append(line)
            continue

        # 1株あたりの株価が分割比率並みに動いた場合は、yfinance 側の分割履歴の
        # 反映漏れ・遅れを疑う(更新はするが別枠で警告する)
        if old_investment > 0 and min_shares > 0:
            old_price = old_investment / min_shares
            price_ratio = price / old_price
            if price_ratio >= SPLIT_LIKE_RATIO or price_ratio <= 1 / SPLIT_LIKE_RATIO:
                split_like.append(
                    f"{label}: 1株 {old_price:,.0f}円 → {price:,.0f}円 (×{price_ratio:.2f})"
                )

        if old_investment > 0:
            change = abs(new_investment - old_investment) / old_investment
            if change >= LARGE_CHANGE_THRESHOLD:
                large_changes.append(
                    f"{m_name.group(1)}({m_code.group(1)}): "
                    f"{old_investment:,}円 → {new_investment:,}円 ({change * 100:.0f}%変動)"
                )

        new_yield = (
            round(annual_value / new_investment * 100, 1)
            if new_investment > 0 and annual_value > 0
            else 0.0
        )

        new_line = line
        price_date = close_dates[m_code.group(1)].isoformat()
        new_line = re.sub(r"approxInvestment: \d+", f"approxInvestment: {new_investment}", new_line, count=1)
        new_line = re.sub(r"yieldPercent: [\d.]+", f"yieldPercent: {new_yield}", new_line, count=1)
        # lastVerified(内容の検証日)には触れない。priceUpdatedAt のみ更新/追加する。
        if re.search(r'priceUpdatedAt: "[\d-]+"', new_line):
            new_line = re.sub(r'priceUpdatedAt: "[\d-]+"', f'priceUpdatedAt: "{price_date}"', new_line, count=1)
        else:
            new_line = re.sub(r'(lastVerified: "[\d-]+")', rf'\1, priceUpdatedAt: "{price_date}"', new_line, count=1)
        out_lines.append(new_line)
        updated_names.append(m_name.group(1))

    new_content = "".join(out_lines)
    new_content = re.sub(
        r'export const DATA_LAST_UPDATED = "[\d-]+";',
        f'export const DATA_LAST_UPDATED = "{today}";',
        new_content,
        count=1,
    )
    YUTAI_DATA_PATH.write_text(new_content, encoding="utf-8")

    print(f"更新: {len(updated_names)}銘柄", file=sys.stderr)
    print(f"分割・併合の確認待ち(据え置き): {len(split_pending)}銘柄", file=sys.stderr)
    print(f"取得失敗(変更なし): {len(failed)}銘柄", file=sys.stderr)

    print(f"2倍・半分の保護(据え置き): {len(guarded)}銘柄", file=sys.stderr)
    for item in guarded:
        print(f"  {item}", file=sys.stderr)

    summary_path = SUMMARY_PATH
    summary_path.parent.mkdir(parents=True, exist_ok=True)
    with open(summary_path, "w", encoding="utf-8") as f:
        f.write(f"## 株価自動更新サマリー({today})\n\n")
        f.write(f"- 更新: {len(updated_names)}銘柄\n")
        f.write(f"- 分割・併合の確認待ち(据え置き): {len(split_pending)}銘柄\n")
        f.write(f"- 取得失敗(変更なし): {len(failed)}銘柄\n\n")
        f.write(f"- 2倍・半分の保護で据え置き: {len(guarded)}銘柄\n\n")
        if guarded:
            f.write("### 🛑 投資額が2倍以上・半分以下になるため据え置いた銘柄(要対応)\n\n")
            f.write(
                "適時開示で分割・併合と分割後の優待の対象株数を確認し、minShares を修正して "
                "scripts/data/confirmed_splits.json に登録してください。\n\n"
            )
            for line in guarded:
                f.write(f"- {line}\n")
            f.write("\n")
        if split_pending:
            f.write("### 🛑 株式分割・併合のため株価を据え置いた銘柄(要対応)\n\n")
            f.write(
                "優待内容の確認日(lastVerified)より後に分割・併合がありました。適時開示で"
                "分割後の必要株数(minShares)と優待の対象株数を確認して修正し、lastVerified を"
                "更新すると次回から株価が更新されます。\n\n"
            )
            for line in split_pending:
                f.write(f"- {line}\n")
            f.write("\n")
        if split_like:
            f.write("### ⚠️ 1株あたり株価が分割・併合並みに動いた銘柄(分割の反映漏れの可能性)\n\n")
            for line in split_like:
                f.write(f"- {line}\n")
            f.write("\n")
        if large_changes:
            f.write(f"### ⚠️ 前回比{int(LARGE_CHANGE_THRESHOLD * 100)}%以上動いた銘柄(要確認)\n\n")
            for line in large_changes:
                f.write(f"- {line}\n")
            f.write("\n")
        if failed:
            f.write("### 取得失敗した銘柄コード(上場廃止・コード変更の可能性、要確認)\n\n")
            f.write(", ".join(failed) + "\n")

    return 0


if __name__ == "__main__":
    sys.exit(main())
