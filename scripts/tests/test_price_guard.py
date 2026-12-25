"""実行: cd scripts && python -m unittest discover -s tests"""

import sys
import tempfile
import types
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

from fetch.price_guard import decide_investment, load_confirmed_splits

# 分割前の株価(1株)。yfinance を使わずに更新処理を確かめるための値
PRE_SPLIT_PRICE = {"9104": 7073.0, "3490": 3215.0}


def line(code, min_shares, investment):
    return (
        f'  {{ id: "x{code}", code: "{code}", name: "n{code}", minShares: {min_shares}, '
        f'annualValue: 4000, approxInvestment: {investment}, yieldPercent: 0.6, '
        'lastVerified: "2026-12-24", priceUpdatedAt: "2026-12-23" },\n'
    )


class DecideTest(unittest.TestCase):
    def setUp(self):
        self.splits = load_confirmed_splits()

    def check(self, code, min_shares, old, today, price):
        return decide_investment(price, min_shares, old, self.splits[code], today)

    def test_before_ex_date_does_not_triple(self):
        for code, shares, old in (("9104", 300, 707300), ("3490", 100, 107167)):
            new, reason = self.check(code, shares, old, date(2026, 12, 26), PRE_SPLIT_PRICE[code])
            self.assertEqual(reason, "")
            self.assertAlmostEqual(new / old, 1.0, places=2)

    def test_after_ex_date_uses_raw_price(self):
        new, _ = self.check("9104", 300, 707300, date(2026, 12, 29), 7073 / 3)
        self.assertEqual(new, 707300)

    def test_without_confirmation_large_change_is_held(self):
        for price in (7073.0, 1000.0):
            new, reason = decide_investment(price, 300, 707300, None, date(2026, 12, 26))
            self.assertIsNone(new)
            self.assertIn("説明できない", reason)

    def test_boundaries(self):
        today = date(2026, 12, 26)
        self.assertIsNone(decide_investment(200, 100, 10000, None, today)[0])
        self.assertIsNone(decide_investment(50, 100, 10000, None, today)[0])
        self.assertEqual(decide_investment(199, 100, 10000, None, today)[0], 19900)

    def test_min_shares_not_reflected_is_held(self):
        new, reason = self.check("9104", 100, 707300, date(2026, 12, 26), 7073.0)
        self.assertIsNone(new)
        self.assertIn("minShares", reason)


class MainTest(unittest.TestCase):
    """更新処理全体。据え置いた行は1文字も変わらないことを確かめる。"""

    def test_main(self):
        with mock.patch.dict(sys.modules, {"yfinance": types.ModuleType("yfinance")}):
            from fetch import update_stock_prices as u
        held = line("1111", 100, 10000)
        data = line("9104", 300, 707300) + line("3490", 100, 107167) + held
        prices = {**PRE_SPLIT_PRICE, "1111": 500.0}

        class Before(date):
            @classmethod
            def today(cls):
                return date(2026, 12, 26)

        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "data.ts"
            path.write_text(data, encoding="utf-8")
            summary = Path(tmp) / "summary.md"
            with mock.patch.object(u, "YUTAI_DATA_PATH", path), \
                    mock.patch.object(u, "SUMMARY_PATH", summary), \
                    mock.patch.object(u, "date", Before), \
                    mock.patch.object(u, "fetch_price_and_splits", lambda c: (prices[c], [], date(2026, 12, 25))):
                u.main()
            out = path.read_text(encoding="utf-8").splitlines(keepends=True)
            self.assertIn("approxInvestment: 707300", out[0])
            self.assertIn("approxInvestment: 107167", out[1])
            self.assertEqual(out[2], held)
            self.assertIn("n1111(1111)", summary.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
