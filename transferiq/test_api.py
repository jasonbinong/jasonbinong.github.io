import unittest
import json
from pathlib import Path
from fastapi.testclient import TestClient
from predict_api import app

class TestService(unittest.TestCase):
    def test_replay(self):
        client = TestClient(app)
        for row in json.loads(Path(__file__).with_name("forecasts.json").read_bytes())["2025"]["players"]:
            data = {k: row[k] for k in ("cost","minutes","ga","age","league","role")}
            response = client.post("/predict", json=data)
            self.assertEqual(response.json()["forecast_eur_m"],row["forecast"])
        self.assertEqual(client.post("/predict",json=dict(data,minutes=0)).status_code,422)
