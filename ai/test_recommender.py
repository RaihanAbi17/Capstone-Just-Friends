import pytest
from recommender import recommend, load_catalog, extract_tags_rules, BULK_MIN

CAT = load_catalog()
VALID = {v["id"] for v in CAT}

def ids(**kw):
    return [r["id"] for r in recommend(**kw)["rekomendasi"]]

# (preferensi, id yang HARUS jadi top-1/ada di top-3)
def test_manis_segar_mangga_top3():
    assert "mangga" in ids(jumlah_orang=5, preferensi_rasa="manis dan segar")

def test_creamy_kental_alpukat_top1():
    assert ids(jumlah_orang=5, preferensi_rasa="creamy, kental, lembut")[0] == "alpukat"

def test_sedikit_asam_jambu_top3():
    assert "jambu" in ids(jumlah_orang=5, preferensi_rasa="suka yang sedikit asam, kental")

def test_hidrasi_buah_naga_top1():
    assert ids(jumlah_orang=5, preferensi_rasa="yang bikin terhidrasi, elektrolit")[0] == "buah_naga" or \
           ids(jumlah_orang=5, preferensi_rasa="hidrasi")[0] == "buah_naga"

def test_melon_manis_juicy_refreshing():
    assert "melon" in ids(jumlah_orang=5, preferensi_rasa="manis juicy refreshing")

def test_tanpa_input_best_seller_unggul():
    r = ids(jumlah_orang=5)
    assert r[:2] == ["mangga", "alpukat"]

def test_tidak_asam_menurunkan_jambu():
    skor = {r["id"]: r["skor"] for r in recommend(5, preferensi_rasa="manis, tidak asam", top_k=5)["rekomendasi"]}
    assert skor["jambu"] < skor["mangga"]

def test_negasi_tidak_terbaca_positif():
    tags, hindari = extract_tags_rules("yang tidak terlalu asam ya")
    assert "asam_ringan" not in tags and "asam_ringan" in hindari

def test_ringan_jadi_segar_hidrasi():
    tags, _ = extract_tags_rules("yang ringan aja")
    assert "segar" in tags and "hidrasi" in tags

def test_katalog_valid_dan_tanpa_mix():
    assert "mix" not in VALID
    assert all(isinstance(v["harga"], int) for v in CAT)
    assert {v["id"]: v["harga"] for v in CAT} == {
        "mangga": 11000, "alpukat": 13000, "jambu": 11000, "buah_naga": 11000, "melon": 11000,
        "pink_mango": 15000, "avocado_choco_melt": 15000}

def test_hanya_varian_katalog():
    for r in recommend(12, "kantor", "apa saja", top_k=10)["rekomendasi"]:
        assert r["id"] in VALID

def test_bulk_porsi_campur_rasa():
    out = recommend(BULK_MIN + 10, "kantor", "manis")
    assert out["bulk"] is True
    assert sum(out["porsi_saran_persen"].values()) == 100
    assert set(out["porsi_saran_persen"]) <= VALID
    assert not recommend(BULK_MIN - 1)["bulk"]

def test_mix_custom_diberi_catatan():
    assert "catatan_mix" in recommend(5, preferensi_rasa="mau mix campur")

def test_kadar_gula_valid_dan_tidak_mengubah_ranking():
    a = ids(jumlah_orang=5, preferensi_rasa="manis")
    b = ids(jumlah_orang=5, preferensi_rasa="manis", kadar_gula="tanpa_gula_tambahan")
    assert a == b
    with pytest.raises(ValueError):
        recommend(5, kadar_gula="ngasal")

def test_jumlah_tidak_valid():
    for bad in (0, -3):
        with pytest.raises(ValueError):
            recommend(bad)

def test_fallback_jika_ai_error():
    def rusak(_): raise RuntimeError("API down")
    out = recommend(10, "arisan", "manis", tag_extractor=rusak)
    assert out["rekomendasi"] and out["sumber_tag"] == "aturan"

def test_output_ai_tidak_valid_dibuang():
    out = recommend(10, "", "x", tag_extractor=lambda t: ["durian", "manis"])
    assert all(r["id"] in VALID for r in out["rekomendasi"])
    assert "durian" not in out["input"]["tag_terdeteksi"]


def test_coklat_acm_top1():
    assert ids(jumlah_orang=5, preferensi_rasa="yang coklat dan creamy")[0] == "avocado_choco_melt"

def test_strawberry_susu_pink_mango_top1():
    assert ids(jumlah_orang=5, preferensi_rasa="yang ada susu strawberry manis")[0] == "pink_mango"

def test_pm_acm_hanya_untuk_po_bukan_cfd():
    po = {r["id"] for r in recommend(5, top_k=10)["rekomendasi"]}
    cfd = {r["id"] for r in recommend(5, top_k=10, kanal="cfd")["rekomendasi"]}
    assert {"pink_mango", "avocado_choco_melt"} <= po
    assert not ({"pink_mango", "avocado_choco_melt"} & cfd)

def test_varian_nonaktif_tidak_direkomendasikan():
    kat = [dict(v) for v in load_catalog()]
    for v in kat:
        if v["id"] == "pink_mango":
            v["aktif"] = False
    out = recommend(5, preferensi_rasa="susu strawberry", top_k=10, catalog=kat)
    assert "pink_mango" not in [r["id"] for r in out["rekomendasi"]]

def test_harga_pm_acm_terkonfirmasi_15k():
    r = {x["id"]: x for x in recommend(5, top_k=10)["rekomendasi"]}
    for vid in ("pink_mango", "avocado_choco_melt"):
        assert r[vid]["harga"] == 15000 and r[vid]["harga_terkonfirmasi"] is True
