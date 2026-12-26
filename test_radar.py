import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from api import app
import radar

NOW = 1767225600
PATH = "/api/v1/radar/frames"


def frame(t):
    return {"time": t, "path": f"/v2/radar/{t}"}


def payload(*frames):
    return {"host": radar.HOST, "radar": {"past": list(frames), "nowcast": [frame(NOW+600)]}}


class RadarTests(unittest.TestCase):
    def test_order_and_validation(self):
        data = payload(frame(NOW), frame(NOW-600), frame(NOW), frame(NOW+2),
                       {"time": NOW-1, "path": "/v2/radar/../bad"}, None)
        self.assertEqual(radar.parse(data, NOW), [frame(NOW-600), frame(NOW)])
        for bad in [None, payload(), payload(frame(NOW-3601)), dict(data, host="https://example.org")]:
            with self.assertRaises(ValueError):
                radar.parse(bad, NOW)

    def test_bounded(self):
        frames = radar.parse(payload(*(frame(NOW-i*60) for i in range(25))), NOW)
        self.assertEqual(len(frames), 13)
        self.assertEqual(frames[-1], frame(NOW))

    def test_cache_failure_and_recovery(self):
        with patch.object(radar, "cache", None), patch.object(radar, "retry_at", 0), \
                patch.object(radar, "time", return_value=NOW) as clock, \
                patch.object(radar, "download", return_value=payload(frame(NOW))) as get, \
                TestClient(app) as client:
            self.assertFalse(client.get(PATH).json()["stale"])
            client.get(PATH)
            get.assert_awaited_once()
            clock.return_value += 601
            get.side_effect = httpx.ReadTimeout("fixture")
            self.assertTrue(client.get(PATH).json()["stale"])
            clock.return_value += 3600
            self.assertEqual(client.get(PATH).status_code, 503)
            self.assertEqual(client.get("/api/v1/health").status_code, 200)
            clock.return_value += 61
            get.side_effect = None
            get.return_value = payload(frame(clock.return_value))
            self.assertFalse(client.get(PATH).json()["stale"])
