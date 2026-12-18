"""
Uji API Just Friends tanpa menjalankan server dan tanpa API key asli.
Jalankan:  python test_api.py      atau      pytest -q
Pastikan bulk_recommender.py, penjelasan_paket.py, pendeteksi_pesanan.py berada di folder yang sama.
"""
import os

os.environ.pop("GEMINI_API_KEY", None)
os.environ["INTERNAL_API_KEY"] = "kunci-uji"

from fastapi.testclient import TestClient

import main
from bulk_recommender import recommend_package, rp

client = TestClient(main.app)
KUNCI = {"X-API-Key": "kunci-uji"}


def test_health():
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"
    assert "GEMINI" not in r.text and "kunci" not in r.text.lower()


def test_rekomendasi_valid():
    r = client.post("/rekomendasi-paket", json={"jumlah_tamu": 25, "jenis_acara": "pernikahan", "budget": 2000000,
                                                "preferensi": ["segar", "manis"]})
    assert r.status_code == 200
    d = r.json()
    assert d["dalam_budget"] is True and d["total_harga"] <= 2000000
    assert d["total_botol"] >= 25 and "prefill_formulir" in d and "penjelasan" not in d


def test_rekomendasi_budget_kurang():
    r = client.post("/rekomendasi-paket", json={"jumlah_tamu": 30, "jenis_acara": "arisan/keluarga", "budget": 100000})
    assert r.status_code == 200
    d = r.json()
    assert d["dalam_budget"] is False and d["catatan"]


def test_rekomendasi_input_tidak_valid():
    for body in [
        {"jumlah_tamu": 0, "jenis_acara": "pernikahan", "budget": 100000},
        {"jumlah_tamu": 10, "jenis_acara": "pernikahan", "budget": -5},
        {"jumlah_tamu": "banyak", "jenis_acara": "pernikahan", "budget": 100000},
        {"jumlah_tamu": 10, "budget": 100000, "preferensi": ["x"] * 11},
    ]:
        assert client.post("/rekomendasi-paket", json=body).status_code == 422, body


def test_penjelasan_tanpa_api_key_memakai_template():
    r = client.post("/rekomendasi-paket", json={"jumlah_tamu": 25, "jenis_acara": "pernikahan", "budget": 2000000,
                                                "dengan_penjelasan": True})
    p = r.json()["penjelasan"]
    assert r.status_code == 200 and p["sumber"] == "template" and p["teks"]


def _fake_llm_untuk(body):
    hasil = recommend_package(body["jumlah_tamu"], body["jenis_acara"], body["budget"], body.get("preferensi", []))
    daftar = ", ".join(f"{p['varian']} {p['jumlah']}" for p in hasil["paket"])
    teks = (f"Untuk {hasil['input']['jumlah_tamu']} tamu, kami sarankan {hasil['total_botol']} botol: {daftar}. "
            f"Totalnya {rp(hasil['total_harga'])}, masih dalam budget {rp(body['budget'])} dengan sisa {rp(hasil['sisa_budget'])}.")
    return lambda prompt: teks


def test_penjelasan_dengan_llm_tiruan_dan_pembatas_laju():
    body = {"jumlah_tamu": 25, "jenis_acara": "pernikahan", "budget": 2000000, "dengan_penjelasan": True}
    asli_fn, asli_ip, asli_gl = main._ambil_llm_fn, main.limiter_ip, main.limiter_global
    try:
        fake = _fake_llm_untuk(body)
        main._ambil_llm_fn = lambda: fake
        main.limiter_ip, main.limiter_global = main.BatasLaju(2), main.BatasLaju(100)
        assert client.post("/rekomendasi-paket", json=body).json()["penjelasan"]["sumber"] == "llm"
        assert client.post("/rekomendasi-paket", json=body).json()["penjelasan"]["sumber"] == "llm"
        ketiga = client.post("/rekomendasi-paket", json=body)           # melewati batas -> tetap sukses, pakai template
        assert ketiga.status_code == 200
        p = ketiga.json()["penjelasan"]
        assert p["sumber"] == "template" and "batas" in p["alasan_fallback"]
    finally:
        main._ambil_llm_fn, main.limiter_ip, main.limiter_global = asli_fn, asli_ip, asli_gl


def test_llm_error_tidak_menggagalkan_rekomendasi():
    def boom(prompt):
        raise TimeoutError()
    asli_fn = main._ambil_llm_fn
    try:
        main._ambil_llm_fn = lambda: boom
        r = client.post("/rekomendasi-paket", json={"jumlah_tamu": 25, "jenis_acara": "pernikahan", "budget": 2000000,
                                                    "dengan_penjelasan": True})
        assert r.status_code == 200 and r.json()["penjelasan"]["sumber"] == "template"
    finally:
        main._ambil_llm_fn = asli_fn


ORDER_LAMA = {"id": "JF-001", "nama": "Budi Santoso", "nomor_wa": "081200000001", "varian": "Mangga", "jumlah": 12,
              "waktu": "2026-12-05 08:00"}
ORDER_BARU = {"id": "JF-002", "nama": "Budi Santoso", "nomor_wa": "+62 812-0000-0001", "varian": "mangga", "jumlah": 12,
              "waktu": "2026-12-05T08:07:00"}


def test_endpoint_internal_butuh_kunci():
    body = {"pesanan": ORDER_BARU, "pembanding": [ORDER_LAMA]}
    assert client.post("/periksa-pesanan", json=body).status_code == 401
    assert client.post("/periksa-pesanan", json=body, headers={"X-API-Key": "salah"}).status_code == 401
    assert client.post("/periksa-semua", json={"pesanan": [ORDER_LAMA]}).status_code == 401
    assert client.post("/periksa-pesanan", json=body, headers=KUNCI).status_code == 200


def test_periksa_pesanan_duplikat():
    r = client.post("/periksa-pesanan", json={"pesanan": ORDER_BARU, "pembanding": [ORDER_LAMA]}, headers=KUNCI)
    d = r.json()
    assert d["perlu_ditinjau"] is True and d["flag"] == ["duplikat"] and d["order_terkait"] == ["JF-001"]
    assert set(d) == {"order_id", "perlu_ditinjau", "flag", "label", "alasan", "order_terkait"}


def test_periksa_pesanan_normal_dan_data_tidak_diubah():
    r = client.post("/periksa-pesanan", json={"pesanan": ORDER_BARU, "pembanding": []}, headers=KUNCI)
    assert r.json()["perlu_ditinjau"] is False


def test_waktu_rusak_tidak_membuat_error():
    rusak = dict(ORDER_BARU, waktu="bukan-tanggal")
    r = client.post("/periksa-pesanan", json={"pesanan": rusak, "pembanding": [ORDER_LAMA]}, headers=KUNCI)
    assert r.status_code == 200 and r.json()["perlu_ditinjau"] is False and "error" in r.json()


def test_periksa_semua():
    kacau = dict(ORDER_BARU, id="JF-003", jumlah=0, waktu="2026-12-05 09:00", nomor_wa="081200000077")
    besar = dict(ORDER_BARU, id="JF-004", jumlah=500, waktu="2026-12-05 09:10", nomor_wa="081200000078", nama="Kevin")
    rusak = dict(ORDER_BARU, id="JF-005", waktu="???")
    r = client.post("/periksa-semua", json={"pesanan": [ORDER_LAMA, ORDER_BARU, kacau, besar, rusak]}, headers=KUNCI)
    assert r.status_code == 200
    d = r.json()
    assert len(d["hasil"]) == 5                       # tidak ada pesanan yang hilang
    per_id = {h["order_id"]: h for h in d["hasil"]}
    assert per_id["JF-001"]["perlu_ditinjau"] is False
    assert "duplikat" in per_id["JF-002"]["flag"]
    assert "jumlah_tidak_wajar" in per_id["JF-003"]["flag"] and "jumlah_tidak_wajar" in per_id["JF-004"]["flag"]
    assert "error" in per_id["JF-005"] and d["jumlah_ditandai"] == 3


def test_validasi_ukuran():
    assert client.post("/rekomendasi-paket", json={"jumlah_tamu": 10, "budget": 1e12}).status_code == 422
    panjang = dict(ORDER_BARU, nama="x" * 500)
    assert client.post("/periksa-pesanan", json={"pesanan": panjang}, headers=KUNCI).status_code == 422


if __name__ == "__main__":
    uji = [(n, f) for n, f in sorted(globals().items()) if n.startswith("test_") and callable(f)]
    for nama, fn in uji:
        fn()
        print("lulus:", nama)
    print(f"\nSemua {len(uji)} uji API lulus")
