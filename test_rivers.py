import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
import httpx

from api import app
import rivers

BASE = "/api/v1/river-levels"
NOW = 1767225600


def sample(ref="L1206", value=0.0, stamp="2026-01-01T00:00:00Z"):
    return {"dateTime": stamp, "value": value, "measure": "https://example.org/" + rivers.measure(ref)}


class RiverTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.clock = patch("rivers.time", return_value=NOW).start()
        self.fetch = patch("rivers.download", return_value={"items": [sample()]}).start()
        self.addCleanup(patch.stopall)
        self.addCleanup(rivers.cache.clear)
        self.addCleanup(rivers.retry_after.clear)

    def test_bounds_and_unknown_station(self):
        self.assertEqual(len(self.client.get(BASE).json()["features"]), 9)
        local = self.client.get(BASE + "?west=-2.03&east=-2.02&south=53.74&north=53.75")
        self.assertEqual([x["id"] for x in local.json()["features"]], ["L1206"])
        self.assertFalse(self.client.get(BASE + "?west=1").json()["features"])
        self.assertEqual(self.client.get(BASE + "?north=91").status_code, 422)
        self.assertEqual(self.client.get(BASE + "/other").status_code, 404)
        self.fetch.assert_not_called()

    def test_exact_measure_and_latest_valid_time(self):
        voltage = sample(value=9)
        voltage["measure"] = voltage["measure"][:-1] + "V"
        items = [sample(), voltage, sample("F1207"), sample(value=True),
                 sample(value=float("nan")), sample(value=None), sample(stamp="bad"),
                 sample(value=2, stamp="2025-12-31T23:45:00Z"),
                 sample(value=3, stamp="2026-01-01T00:15:00Z")]
        self.assertEqual(rivers.parse_reading("L1206", {"items": items}, NOW), (NOW, 0))
        with self.assertRaises(ValueError):
            rivers.parse_reading("L1206", {"items": [voltage]}, NOW)

    def test_cache_failure_and_expiry(self):
        url = BASE + "/L1206"
        self.assertEqual(self.client.get(url).json()["status"], "recent")
        self.clock.return_value += 899
        self.assertEqual(self.client.get(url).json()["level"], 0)
        self.fetch.assert_awaited_once()
        self.clock.return_value += 1
        self.fetch.side_effect = httpx.ReadTimeout("test")
        stale = self.client.get(url).json()
        self.assertEqual(stale["status"], "stale")
        self.assertEqual(self.client.get(BASE + "/F1207").json()["status"], "unavailable")
        self.assertEqual(self.client.get("/api/v1/health").status_code, 200)
        self.clock.return_value += 86400
        self.assertIsNone(self.client.get(url).json()["level"])

    def test_old_observation_on_new_fetch(self):
        self.clock.return_value += 3600
        self.assertEqual(self.client.get(BASE + "/L1206").json()["status"], "stale")

    def test_tributaries(self):
        self.assertEqual(set(rivers.REFERENCES), set(rivers.STATIONS))
        sites = self.client.get(BASE).json()["features"]
        for ref, river in [("L1231", "Hebden Water"), ("L1221", "Cragg Brook"),
                           ("L1207", "Walsden Water")]:
            props = next(s["properties"] for s in sites if s["id"] == ref)
            self.assertEqual(props["river"], river)
            self.assertGreater(props["record_m"], props["normal_top_m"])
            self.fetch.return_value = {"items": [sample(ref, 0.2)]}
            self.assertEqual(self.client.get(BASE + "/" + ref).json()["level"], 0.2)

    def test_display_bands(self):
        self.assertEqual(rivers.band("L1207", 1.60), "green")
        self.assertEqual(rivers.band("L1207", 1.61), "amber")
        self.assertEqual(rivers.band("L1207", 1.85), "amber")
        self.assertEqual(rivers.band("L1207", 1.851), "red")
        for ref in ("L12062", "L1221"):
            self.assertEqual(rivers.band(ref, 0), "amber")
        self.clock.return_value += 3700
        self.assertIsNone(self.client.get(BASE + "/L1206").json()["band"])
