import os
from fastapi.testclient import TestClient
import api

client = TestClient(api.app)
BODY = [
    {"id": "P1", "name": "Nadia Putri", "phone": "081200000001", "created_at": "2026-11-06T10:00:00", "items": {"alpukat": 2, "melon": 1}},
    {"id": "P2", "name": "Nadia Putri", "phone": "081200000001", "created_at": "2026-11-06T10:04:00", "items": {"alpukat": 2, "melon": 1}},
]

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_requires_internal_key():
    os.environ["INTERNAL_API_KEY"] = "unit-test-secret"
    response = client.post("/api/check-orders", json=BODY)
    assert response.status_code == 401

def test_detects_duplicate_with_valid_key():
    os.environ["INTERNAL_API_KEY"] = "unit-test-secret"
    response = client.post("/api/check-orders", json=BODY, headers={"X-API-Key": "unit-test-secret"})
    assert response.status_code == 200
    data = response.json()
    assert [flag["order_id"] for flag in data["ganda"]] == ["P2"]
    assert data["ganda"][0]["terkait"] == "P1"
