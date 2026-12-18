from datetime import datetime as D, timedelta

import pytest

from order_checker import (Order, analyze, detect_duplicates, detect_unusual, items_similarity, name_similarity,
                           normalize_name, normalize_phone, orders_from_csv, parse_items_text, phone_similarity)
from evaluate_checker import evaluate_seed, baseline_exact, prf

T0 = D(2026, 11, 6, 10, 0)


def o(id, name="Nadia Putri", phone="081200000001", minutes=0, items=None, days=0):
    return Order(id, name, phone, T0 + timedelta(minutes=minutes, days=days), items if items is not None else {"alpukat": 2, "melon": 1})


def dup_ids(orders, **kw):
    return {f.order_id for f in detect_duplicates(orders, **kw)}


# ---------- normalisasi & kemiripan ----------
def test_normalisasi_nomor_dan_nama():
    assert normalize_phone("+62 812-0000-0001") == normalize_phone("0812 0000 0001") == "6281200000001"
    assert normalize_name("Kak Nadia Putri") == normalize_name("nadia putri") == "nadia putri"


def test_kemiripan():
    assert name_similarity("Nadia Putri", "Nadya Putri") > 0.85
    assert name_similarity("Kak Hanny", "Hanny & Lia") >= 0.9
    assert name_similarity("Nadia Putri", "Rizky Pratama") < 0.5
    assert phone_similarity("081200000001", "081200000002") == 0.7   # beda satu digit
    assert phone_similarity("081200000001", "085700000009") == 0.0
    assert items_similarity({"a": 2}, {"a": 2}) == 1.0
    assert items_similarity({"a": 2}, {"b": 2}) == 0.0
    assert items_similarity({"a": 2}, {"a": 3}) == pytest.approx(2 / 3)


# ---------- pesanan ganda: harus ditandai ----------
def test_ganda_persis_hanya_yang_baru_ditandai():
    a, b = o("A"), o("B", minutes=3)
    flags = detect_duplicates([b, a])  # urutan input tidak berpengaruh
    assert [f.order_id for f in flags] == ["B"] and flags[0].related_id == "A"
    assert any("isi pesanan identik" in r for r in flags[0].reasons)


@pytest.mark.parametrize("kwargs", [
    {"phone": "+62 812-0000-0001"},     # format nomor beda
    {"phone": "081200000009"},          # salah ketik satu digit
    {"name": "Nadya Putri"},            # salah ketik nama
    {"items": {"alpukat": 3, "melon": 1}},  # jumlah direvisi
])
def test_ganda_variasi_ditandai(kwargs):
    assert dup_ids([o("A"), o("B", minutes=6, **kwargs)]) == {"B"}


# ---------- pesanan ganda: TIDAK boleh ditandai ----------
def test_pelanggan_langganan_pesan_lagi_di_po_berikutnya():
    assert dup_ids([o("A"), o("B", days=14)]) == set()


def test_orang_berbeda_isi_sama():
    assert dup_ids([o("A"), o("B", name="Rizky Pratama", phone="085700000009", minutes=5)]) == set()


def test_pelanggan_sama_isi_berbeda():
    assert dup_ids([o("A"), o("B", minutes=10, items={"mangga": 1})]) == set()


def test_nama_mirip_nomor_dan_isi_berbeda():
    assert dup_ids([o("A", name="Kak Hanny"), o("B", name="Kak Hanny & Lia", phone="085700000009", minutes=8, items={"melon": 1})]) == set()


def test_di_luar_jendela_waktu():
    assert dup_ids([o("A"), o("B", minutes=31)]) == set()
    assert dup_ids([o("A"), o("B", minutes=31)], window=45) == {"B"}


def test_tidak_ada_pesanan_diubah():
    orders = [o("A"), o("B", minutes=2)]
    snapshot = [(x.id, dict(x.items)) for x in orders]
    res = analyze(orders)
    assert [(x.id, dict(x.items)) for x in orders] == snapshot and "tidak ada pesanan yang dihapus" in res["catatan"].lower()


# ---------- jumlah tidak wajar ----------
def ids_unusual(orders):
    return {f.order_id: f for f in detect_unusual(orders)}


def test_isi_kosong_dan_melebihi_batas():
    r = ids_unusual([o("A", items={}), o("B", phone="085700000002", items={"mangga": 250})])
    assert set(r) == {"A", "B"} and r["A"].score == 1.0


def test_pelanggan_baru_jumlah_besar():
    assert "A" in ids_unusual([o("A", items={"mangga": 80})])


def test_bulk_langganan_jumlah_biasa_tidak_ditandai():
    bulk = lambda i, d: o(i, name="Risyad", phone="085700000003", days=d, items={"mangga": 13, "alpukat": 12, "jambu": 2, "buah_naga": 7, "melon": 1})
    assert ids_unusual([bulk("A", 0), bulk("B", 14), bulk("C", 28)]) == {}


def test_salah_ketik_nol_ditandai():
    orders = [o("A", items={"mangga": 2}), o("B", days=14, items={"mangga": 2}), o("C", days=28, items={"mangga": 30})]
    r = ids_unusual(orders)
    assert set(r) == {"C"} and "satu varian" in " ".join(r["C"].reasons)


def test_pelanggan_kecil_naik_jadi_bulk_campur_tidak_ditandai():
    orders = [o("A", items={"mangga": 1}), o("B", days=14, items={"mangga": 8, "alpukat": 7, "jambu": 6, "melon": 5})]
    assert ids_unusual(orders) == {}


# ---------- impor CSV dari website ----------
def test_parse_items_dan_csv(tmp_path):
    assert parse_items_text("2 x Jus Alpukat, 1 x Pinky Mango") == {"alpukat": 2, "pink_mango": 1}
    f = tmp_path / "rekap.csv"
    f.write_text(
        "ID,Dibuat,Nama,WhatsApp,Pesanan\n"
        '"JF-1","2026-11-06T10:02:00","Nadia Putri","6281200000001","2 x Jus Alpukat, 1 x Jus Melon"\n'
        '"JF-2","2026-11-06T10:05:00","Nadia Putri","6281200000001","2 x Jus Alpukat, 1 x Jus Melon"\n'
        '"JF-3","2026-11-06T10:09:00","Rizky","6285700000001","90 x Jus Mangga"\n', encoding="utf-8-sig")
    res = analyze(orders_from_csv(str(f)))
    assert [x["order_id"] for x in res["ganda"]] == ["JF-2"]
    assert [x["order_id"] for x in res["tidak_wajar"]] == ["JF-3"]


# ---------- evaluasi di data sintetis (uji asap) ----------
def test_evaluasi_usulan_lebih_baik_dari_baseline():
    orders, labels, td, tu, fd, fu = evaluate_seed(1)
    assert prf(fd, td)[2] > prf(baseline_exact(orders), td)[2] + 0.1
    assert prf(fd, td)[2] >= 0.8
    assert len(tu & fu) / len(tu) >= 0.95
