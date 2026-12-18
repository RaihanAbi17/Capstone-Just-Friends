"""Rekomendasi varian Just Friends (baseline berbasis aturan + hook untuk AI).

Aturan proyek:
- Hanya merekomendasikan varian yang ada di katalog (variants.json).
- Input hanya: jumlah_orang, jenis_acara, preferensi_rasa (+ kadar_gula opsional).
  Jangan kirim nama/nomor pelanggan.
- Selalu ada fallback berbasis aturan jika layanan AI gagal.
"""
from __future__ import annotations
import json
import re
from pathlib import Path
from typing import Callable, Optional

CATALOG_PATH = Path(__file__).parent / "variants.json"
BULK_MIN = 20  # minimal bulk order (pcs), dari UMKM
KADAR_GULA = {"normal", "kurang_manis", "tanpa_gula_tambahan"}  # usulan tim, belum dikonfirmasi UMKM

# Kata kunci pelanggan -> tag rasa (tag mengikuti deskripsi dari UMKM)
KEYWORDS: dict[str, list[str]] = {
    "manis": ["manis", "legit", "sweet"],
    "segar": ["segar", "seger", "fresh", "refreshing", "dingin", "adem", "nyegerin"],
    "creamy": ["creamy", "lembut", "gurih"],
    "kental": ["kental", "tebal", "padat", "kenyang", "mengenyangkan"],
    "tropis": ["tropis", "tropical"],
    "juicy": ["juicy", "berair"],
    "asam_ringan": ["asam", "asem", "kecut"],
    "hidrasi": ["hidrasi", "elektrolit", "haus", "menghidrasi"],
    "berserat": ["serat", "berserat", "fiber"],
    "coklat": ["coklat", "cokelat", "chocolate", "choco", "choco melt"],
    "susu": ["susu", "milky", "milk"],
    "strawberry": ["strawberry", "stroberi", "stoberi"],
}
# kata yang diperluas jadi beberapa tag
ALIASES: dict[str, list[str]] = {
    "ringan": ["segar", "hidrasi"],
}
ALIAS_WORDS: dict[str, list[str]] = {
    "ringan": ["ringan", "light", "tidak berat", "nggak berat", "gak berat"],
}
KNOWN_TAGS = set(KEYWORDS)

# "tidak (terlalu) asam/manis" -> tag yang dihindari
NEGASI = re.compile(r"\b(?:tidak|nggak|ngga|gak|ga|jangan|tanpa|kurang)\s+(?:terlalu\s+)?(asam|asem|kecut|manis)\b")
NEGASI_TAG = {"asam": "asam_ringan", "asem": "asam_ringan", "kecut": "asam_ringan", "manis": "manis"}

TagExtractor = Callable[[str], list[str]]


def load_catalog(path: Path = CATALOG_PATH) -> list[dict]:
    with open(path, encoding="utf-8") as f:
        return json.load(f)["variants"]


def extract_tags_rules(text: str) -> tuple[list[str], list[str]]:
    """Fallback: (tag diinginkan, tag dihindari) dari teks bebas dengan kata kunci."""
    t = (text or "").lower()
    hindari = []
    for m in NEGASI.finditer(t):
        hindari.append(NEGASI_TAG[m.group(1)])
    t = NEGASI.sub(" ", t)  # buang frasa negasi supaya "tidak asam" tidak terbaca "asam"
    for alias, words in ALIAS_WORDS.items():
        if any(re.search(rf"\b{re.escape(w)}\b", t) for w in words):
            t = t + " " + " ".join(ALIASES[alias])
    found = []
    for tag, words in KEYWORDS.items():
        if any(re.search(rf"\b{re.escape(w)}\b", t) for w in words):
            found.append(tag)
    return list(dict.fromkeys(found)), list(dict.fromkeys(hindari))


def _porsi_persen(weights: dict[str, float]) -> dict[str, int]:
    total = sum(weights.values()) or 1.0
    raw = {k: 100 * v / total for k, v in weights.items()}
    out = {k: int(v) for k, v in raw.items()}
    sisa = 100 - sum(out.values())
    for k in sorted(raw, key=lambda k: raw[k] - out[k], reverse=True)[:sisa]:
        out[k] += 1
    return out


def recommend(
    jumlah_orang: int,
    jenis_acara: str = "",
    preferensi_rasa: str | list[str] = "",
    kadar_gula: Optional[str] = None,
    top_k: int = 3,
    tag_extractor: Optional[TagExtractor] = None,
    catalog: Optional[list[dict]] = None,
    kanal: str = "po",
) -> dict:
    """Rekomendasi varian. tag_extractor opsional (mis. LLM); jika gagal -> aturan."""
    if not isinstance(jumlah_orang, int) or jumlah_orang <= 0:
        raise ValueError("jumlah_orang harus bilangan bulat > 0")
    if kadar_gula is not None and kadar_gula not in KADAR_GULA:
        raise ValueError(f"kadar_gula harus salah satu dari {sorted(KADAR_GULA)}")

    catalog = catalog or load_catalog()

    # rata-rata porsi penjualan -> nilai netral untuk varian baru (belum punya riwayat)
    pops = [v["porsi_penjualan"] for v in catalog if v.get("porsi_penjualan") is not None]
    pop_netral = sum(pops) / len(pops) if pops else 0.2

    # 1) Tag dari preferensi
    if isinstance(preferensi_rasa, list):
        pref_text, tags = " ".join(preferensi_rasa), [t for t in preferensi_rasa if t in KNOWN_TAGS]
    else:
        pref_text, tags = preferensi_rasa or "", []
    sumber = "aturan"
    rule_tags, hindari = extract_tags_rules(pref_text)
    tags += rule_tags  # aturan selalu jalan; AI hanya menambah
    if pref_text and tag_extractor:
        try:
            res = tag_extractor(pref_text)
            if isinstance(res, dict):  # {"tags": [...], "hindari": [...]}
                ai_tags, ai_hindari = res.get("tags", []), res.get("hindari", [])
            else:
                ai_tags, ai_hindari = res, []
            tags += [t for t in ai_tags if t in KNOWN_TAGS]  # tag ngawur dibuang
            hindari = list(dict.fromkeys(hindari + [t for t in ai_hindari if t in KNOWN_TAGS]))
            sumber = "ai"
        except Exception:
            pass  # fallback: cukup hasil aturan
    tags = [t for t in dict.fromkeys(tags) if t not in hindari]

    # 2) Skor
    hasil, weights = [], {}
    for v in catalog:
        if not v.get("aktif", True) or kanal not in v.get("kanal", ["po", "cfd"]):
            continue  # varian tidak dijual di kanal ini / sedang tidak dibuka
        pop = v["porsi_penjualan"] if v.get("porsi_penjualan") is not None else pop_netral
        cocok = [t for t in v["tag_rasa"] if t in tags]
        kena_hindari = [t for t in v["tag_rasa"] if t in hindari]

        # Jika pengguna menyebut rasa tertentu, jangan tampilkan varian yang
        # sama sekali tidak memiliki tag tersebut. Preferensi yang dihindari
        # juga menjadi filter, bukan sekadar pengurang skor.
        if tags and not cocok:
            continue
        if kena_hindari:
            continue

        skor = 2.0 * len(cocok) + 2.0 * pop
        alasan = []
        if cocok:
            alasan.append("cocok dengan preferensi: " + ", ".join(cocok))
        if kena_hindari:
            alasan.append("mengandung rasa yang ingin dihindari: " + ", ".join(kena_hindari))
        if v.get("best_seller"):
            alasan.append("best seller")
        if v.get("baru"):
            alasan.append("varian baru")
        hasil.append({
            "id": v["id"], "nama": v["nama"], "harga": v["harga"],
            "harga_terkonfirmasi": v.get("harga_terkonfirmasi", True),
            "skor": round(skor, 2), "alasan": alasan or ["pilihan umum"],
        })
        weights[v["id"]] = max(0.02, pop * (1 + 0.5 * len(cocok)) * (0.5 ** len(kena_hindari)))

    hasil.sort(key=lambda x: (-x["skor"], x["id"]))
    out = {
        "input": {"jumlah_orang": jumlah_orang, "jenis_acara": jenis_acara,
                  "tag_terdeteksi": tags, "tag_dihindari": hindari, "kadar_gula": kadar_gula},
        "sumber_tag": sumber,
        "rekomendasi": hasil[:top_k],
        "bulk": jumlah_orang >= BULK_MIN,
    }
    if out["bulk"]:  # bulk boleh campur rasa -> beri saran porsi, jumlah botol ditentukan perencana paket
        out["porsi_saran_persen"] = _porsi_persen(weights)
        out["catatan_bulk"] = f"Bulk order minimal {BULK_MIN} pcs dan boleh campur rasa."
    if re.search(r"\b(mix|campur|kombinasi)\b", (pref_text or "").lower()):
        out["catatan_mix"] = "Mix bukan menu paten. Tuliskan kombinasi buah yang diinginkan di catatan pesanan."
    return out


if __name__ == "__main__":
    import pprint
    pprint.pprint(recommend(30, "ulang tahun", "yang manis dan segar tapi tidak asam", kadar_gula="kurang_manis"))
