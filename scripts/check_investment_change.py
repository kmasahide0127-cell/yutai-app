"""yutai-data.ts の必要投資額が、マージ先と比べて2倍以上・半分以下になった銘柄を検出する(CI用)。

更新スクリプトを通さない直接の書き換えも対象。次のどちらでも説明できなければ失敗する。
- scripts/data/confirmed_splits.json: 適時開示で確認した分割・併合
- scripts/data/confirmed_corrections.json: 公式資料で確認した最低株数の誤りの訂正(前後の値が完全一致する1回だけ)

使い方: python3 scripts/check_investment_change.py <マージ先の yutai-data.ts> <変更後の yutai-data.ts>
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from fetch.price_guard import ConfirmedSplit, _is_large, load_confirmed_splits, split_explains

CORRECTIONS_PATH = Path(__file__).parent / "data" / "confirmed_corrections.json"


def parse(text: str) -> dict[str, tuple[int, int]]:
    """code → (minShares, approxInvestment)。行の書式が崩されても拾えるよう code の出現位置で区切る。"""
    out: dict[str, tuple[int, int]] = {}
    for block in re.split(r'(?=\bcode:\s*["\'])', text)[1:]:
        code = re.match(r'code:\s*["\']([^"\']+)', block)
        shares = re.search(r"\bminShares:\s*([\d_]+)", block)
        investment = re.search(r"\bapproxInvestment:\s*([\d_]+)", block)
        if code and shares and investment:
            out[code.group(1)] = (int(shares.group(1)), int(investment.group(1)))
    return out


def load_corrections(path: Path = CORRECTIONS_PATH) -> dict[str, tuple[tuple[int, int], tuple[int, int]]]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {
        code: (
            (v["minSharesBefore"], v["investmentBefore"]),
            (v["minSharesAfter"], v["investmentAfter"]),
        )
        for code, v in raw.items()
        if not code.startswith("_")
    }


def find_unexplained(
    base: str,
    head: str,
    splits: dict[str, ConfirmedSplit],
    corrections: dict[str, tuple[tuple[int, int], tuple[int, int]]],
) -> list[str]:
    old, new = parse(base), parse(head)
    if not old or not new:
        return ["yutai-data.ts から銘柄を読み取れません"]
    problems = []
    for code, (old_shares, old_inv) in old.items():
        if code not in new:
            # 銘柄の行は残っているのに値が読めない場合は、検査を素通りさせない
            if re.search(rf'\bcode:\s*["\']{re.escape(code)}["\']', head):
                problems.append(f"{code}: minShares・approxInvestment を数値として読み取れません")
            continue
        new_shares, new_inv = new[code]
        if old_inv <= 0 or not _is_large(new_inv / old_inv):
            continue
        split = splits.get(code)
        if split and split_explains(old_inv, new_inv, old_shares, new_shares, split):
            continue
        if corrections.get(code) == ((old_shares, old_inv), (new_shares, new_inv)):
            continue
        problems.append(
            f"{code}: 必要投資額 {old_inv:,}円 → {new_inv:,}円(×{new_inv / old_inv:.2f})、"
            f"minShares {old_shares} → {new_shares}"
        )
    return problems


def main(argv: list[str]) -> int:
    base, head = (Path(p).read_text(encoding="utf-8") for p in argv)
    problems = find_unexplained(base, head, load_confirmed_splits(), load_corrections())
    if not problems:
        print("必要投資額の急な変化はありません")
        return 0
    print("確認済みの分割・併合で説明できない必要投資額の変化があります:")
    for p in problems:
        print(f"  {p}")
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
