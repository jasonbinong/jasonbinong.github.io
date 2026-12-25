import json
import unittest
from pathlib import Path

import pandas as pd
from evaluation import prepare, audit, report

ROOT = Path(__file__).parent


class ForecastTests(unittest.TestCase):
    def setUp(self):
        self.row = dict(player_id=1, y=2024, mins="900", goals=8, assists=4,
                        league="GB1", name=" A ", role="Left Winger", years=21,
                        cost=2.3, outcome=None)

    def test_transform(self):
        record = prepare(pd.DataFrame([self.row]))[0]
        self.assertEqual(record["name"], "A")
        self.assertEqual(record["ga"], 1.2)
        self.assertIsNone(record["out"])

    def test_duplicate_key(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            prepare(pd.DataFrame([self.row, self.row]))

    def test_invalid_features(self):
        for bad in [dict(cost=0), dict(goals=None), dict(mins=0), dict(league=" "),
                    dict(outcome=-1), dict(assists=float("inf"))]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                prepare(pd.DataFrame([self.row | bad]))

    def test_missing_outcomes(self):
        row = dict(id=1, year=2023, cost=3, forecast=4, forest=4, boost=4, out=4)
        sample = {2023: {"players": [row, row | dict(id=2, out=None, forecast=99)]}}
        frame, errors, bounds = audit(sample)
        self.assertEqual((len(frame), len(errors)), (2, 1))
        self.assertEqual(list(bounds), [1, 1])

    def test_reproduce_report(self):
        data = json.loads((ROOT / "forecasts.json").read_text(encoding="utf8"))
        self.assertEqual(report(data), (ROOT / "EVALUATION.md").read_text(encoding="utf8"))
