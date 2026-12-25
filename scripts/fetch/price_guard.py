"""株価更新の保護。外部パッケージに依存しない(テストで単独に読み込むため)。

必要投資額が前回の2倍以上・半分以下になる更新は、適時開示で確認した分割・併合
(scripts/data/confirmed_splits.json)で説明できる場合を除いて行わない。
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import date, timedelta
from pathlib import Path

CONFIRMED_SPLITS_PATH = Path(__file__).parent.parent / "data" / "confirmed_splits.json"
GUARD_RATIO = 2.0
# yfinance の分割日と開示上の権利落ち日・効力日のずれとして許す日数
DATE_TOLERANCE = timedelta(days=5)


@dataclass(frozen=True)
class ConfirmedSplit:
    ratio: float
    ex_date: date
    effective_date: date
    min_shares_before: int
    min_shares_after: int
    source_url: str

    def matches(self, split_date: date, ratio: float) -> bool:
        near = self.ex_date - DATE_TOLERANCE <= split_date <= self.effective_date + DATE_TOLERANCE
        return near and abs(ratio - self.ratio) < 1e-6


def load_confirmed_splits(path: Path = CONFIRMED_SPLITS_PATH) -> dict[str, ConfirmedSplit]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {
        code: ConfirmedSplit(
            ratio=float(v["ratio"]),
            ex_date=date.fromisoformat(v["exDate"]),
            effective_date=date.fromisoformat(v["effectiveDate"]),
            min_shares_before=int(v["minSharesBefore"]),
            min_shares_after=int(v["minSharesAfter"]),
            source_url=v["sourceUrl"],
        )
        for code, v in raw.items()
        if not code.startswith("_")
    }


def _is_large(ratio: float) -> bool:
    return ratio >= GUARD_RATIO or ratio <= 1 / GUARD_RATIO


def split_explains(
    old_investment: int,
    new_investment: int,
    old_min_shares: int,
    new_min_shares: int,
    split: ConfirmedSplit,
) -> bool:
    """分割で説明できる額 = 前回額 × (株数の比) ÷ 分割比率。そこから2倍・半分以内なら説明できる。"""
    expected = old_investment * new_min_shares / old_min_shares / split.ratio
    return (
        new_min_shares == split.min_shares_after
        and old_min_shares in (split.min_shares_before, split.min_shares_after)
        and expected > 0
        and not _is_large(new_investment / expected)
    )


def decide_investment(
    price: float,
    min_shares: int,
    old_investment: int,
    split: ConfirmedSplit | None,
    today: date,
) -> tuple[int | None, str]:
    """(新しい必要投資額, "") か (None, 更新しない理由) を返す。"""
    if split is not None:
        # 開示で確認した分割後の株数がデータに未反映なら、株価と株数の基準がそろわない
        if min_shares != split.min_shares_after:
            return None, (
                f"開示の分割後の必要株数 {split.min_shares_after} と"
                f"データの minShares {min_shares} が違う"
            )
        # 権利落ち日より前の株価は分割前の水準なので、分割後の水準に換算する
        if today < split.ex_date:
            price = price / split.ratio

    new_investment = round(price * min_shares)
    if old_investment <= 0 or not _is_large(new_investment / old_investment):
        return new_investment, ""

    # このスクリプトは minShares を変えないので、株数の比は分割の記録(前→後)を使う
    if split is not None and split_explains(
        old_investment, new_investment, split.min_shares_before, split.min_shares_after, split
    ):
        return new_investment, ""

    return None, (
        f"必要投資額が {old_investment:,}円 → {new_investment:,}円"
        f"(×{new_investment / old_investment:.2f})。適時開示で確認した分割・併合で説明できない"
    )
