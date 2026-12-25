"""実行: cd scripts && python -m unittest discover -s tests"""

import unittest

from check_investment_change import find_unexplained, load_corrections
from fetch.price_guard import load_confirmed_splits


def data(code, shares, investment):
    return f'  {{ id: "x", code: "{code}", minShares: {shares}, approxInvestment: {investment} }},\n'


class CheckTest(unittest.TestCase):
    def check(self, code, before, after):
        return find_unexplained(
            data(code, *before), data(code, *after), load_confirmed_splits(), load_corrections()
        )

    def test_splits_9104_3490(self):
        # 分割で説明できる変化は通る
        self.assertEqual(self.check("9104", (100, 707300), (300, 707300)), [])
        self.assertEqual(self.check("3490", (100, 321500), (100, 107167)), [])
        # 分割前の株価に分割後の株数を掛けた直接の書き換えは失敗する
        self.assertTrue(self.check("9104", (100, 707300), (300, 2121900)))
        self.assertTrue(self.check("9104", (300, 707300), (300, 2121900)))
        self.assertTrue(self.check("3490", (100, 107167), (100, 321500)))

    def test_without_record(self):
        self.assertTrue(self.check("1111", (100, 10000), (100, 20000)))
        self.assertTrue(self.check("1111", (100, 10000), (100, 5000)))
        self.assertEqual(self.check("1111", (100, 10000), (100, 19999)), [])

    def test_correction_is_exact(self):
        self.assertEqual(self.check("7860", (300, 439200), (100, 146400)), [])
        self.assertTrue(self.check("7860", (300, 439200), (100, 100000)))

    def test_unreadable_value_fails(self):
        head = 'code: "1111", minShares: 100, approxInvestment: 100 * 500'
        base = data("1111", 100, 10000)
        self.assertTrue(find_unexplained(base, head.replace("100 * 500", "PRICE"), {}, {}))


if __name__ == "__main__":
    unittest.main()
