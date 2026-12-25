import unittest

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
                             ["base", "forecast", "levels", "radar"])
            self.assertEqual([item["id"] for item in layers if item["available"]],
                             ["base"])
