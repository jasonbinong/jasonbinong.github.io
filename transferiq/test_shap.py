import json
import math
import unittest
from pathlib import Path

class ExplanationTest(unittest.TestCase):
    def test_all_forecasts(self):
        root = Path(__file__).parent
        reports = json.loads((root/'forecasts.json').read_bytes())
        shap = json.loads((root/'shap.json').read_bytes())
        self.assertEqual(reports.keys(), shap.keys())
        for y, report in reports.items():
            s = shap[y]
            self.assertEqual(len(s['effects']), 6)
            for i,p in enumerate(report['players']):
                log_change = s['base'] + sum(v[i] for v in s['effects'].values())
                self.assertAlmostEqual(p['cost'] * math.exp(log_change), p['forecast'], delta=.00051)
