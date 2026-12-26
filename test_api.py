import unittest
from datetime import datetime, timezone
from unittest.mock import patch

import httpx
import forecast

from fastapi.testclient import TestClient

from api import app


class ApiTests(unittest.TestCase):
    def test_health(self):
        with TestClient(app) as client:
            self.assertEqual(client.get("/api/v1/health").json(), {"status": "ok"})

    def test_catalogue(self):
        with TestClient(app) as client:
            layers = client.get("/api/v1/layers").json()
            self.assertEqual([item["id"] for item in layers],
                             ["base", "forecast", "levels", "rise", "radar"])
            self.assertEqual([item["id"] for item in layers if item["available"]],
                             ["base", "forecast", "levels", "rise", "radar"])


class ForecastTests(unittest.TestCase):
    def setUp(self):
        forecast.cache.clear()
        forecast.requests.clear()
        self.now = 1767225600
        self.clock = patch("forecast.time", return_value=self.now).start()
        self.fetch = patch("forecast.download").start()
        self.addCleanup(patch.stopall)
        self.addCleanup(forecast.cache.clear)
        self.addCleanup(forecast.requests.clear)
        self.client = TestClient(app)
        self.url = "/api/v1/forecast?lat=53.74&lon=-2.01"
        self.fetch.return_value = {
            "latitude": 53.747, "longitude": -2.013, "utc_offset_seconds": 0,
            "hourly_units": dict(zip(forecast.FIELDS, ["°C", "mp/h", "mm"])),
            "hourly": {
                "time": [datetime.fromtimestamp(self.now + 3600*i, timezone.utc)
                         .strftime("%Y-%m-%dT%H:%M") for i in range(26)],
                "temperature_2m": list(range(26)), "wind_speed_10m": [10]*26,
                "precipitation": [None]*26,
            },
        }

    def test_hourly_cache(self):
        data = self.client.get(self.url).json()
        self.assertEqual(data["grid"], [-2.013, 53.747])
        self.assertEqual(len(data["hours"]), 24)
        self.assertEqual(data["hours"][0]["temperature_c"], 1)
        self.assertIsNone(data["hours"][0]["precipitation_mm"])
        self.client.get(self.url)
        self.fetch.assert_awaited_once_with(53.74, -2.01)

    def test_outage(self):
        self.client.get(self.url)
        self.fetch.side_effect = httpx.ReadTimeout("timeout")
        self.clock.return_value += 3600
        data = self.client.get(self.url).json()
        self.assertTrue(data["stale"])
        self.assertEqual(data["hours"][0]["temperature_c"], 2)
        self.assertEqual(self.client.get("/api/v1/forecast?lat=54&lon=-2").status_code, 503)
        self.clock.return_value += 3600
        self.assertEqual(self.client.get(self.url).status_code, 503)
        self.assertEqual(self.client.get("/api/v1/health").status_code, 200)

    def test_invalid_bounds(self):
        self.assertEqual(self.client.get("/api/v1/forecast?lat=91&lon=0").status_code, 422)
        self.fetch.assert_not_called()

    def test_bad_sequence(self):
        times = self.fetch.return_value["hourly"]["time"]
        times[1] = times[0]
        self.assertEqual(self.client.get(self.url).status_code, 503)

    def test_quota(self):
        forecast.requests.extend([self.now]*30)
        self.assertEqual(self.client.get(self.url).status_code, 429)
        self.fetch.assert_not_called()
