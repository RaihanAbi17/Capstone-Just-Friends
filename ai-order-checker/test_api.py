from fastapi.testclient import TestClient

import api

client = TestClient(api.app)

BODY = [
    {"id": "P1", "name": "Nadia Putri", "phone": "081200000001", "created_at": "2026-11-06T10:00:00", "items": {"alpukat": 2, "melon": 1}},
    {"id": "P2", "name": "Nadya Putri", "phone": "+62 812-0000-0001", "created_at": "2026-11-06T10:04:00", "items": {"alpukat": 2, "melon": 1}},
    {"id": "P3", "name": "Rizky", "phone": "085700000009", "created_at": "2026-11-06T10:06:00", "items": {"mangga": 90}},
]


def test_health():
    r = client.get("/health")
    assert r.status_code == 200 and r.json() == {"status": "ok"}


def test_check_orders_menandai_ganda_dan_tidak_wajar():
    r = client.post("/api/check-orders", json=BODY)
    assert r.status_code == 200
    data = r.json()
    assert [f["order_id"] for f in data["ganda"]] == ["P2"] and data["ganda"][0]["terkait"] == "P1"
    assert [f["order_id"] for f in data["tidak_wajar"]] == ["P3"]
    assert "tidak ada pesanan yang dihapus" in data["catatan"].lower()


def test_input_salah_ditolak():
    assert client.post("/api/check-orders", json=[{"id": "A"}]).status_code == 422
