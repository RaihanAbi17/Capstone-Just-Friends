"""Evaluasi sistem rekomendasi varian Just Friends pada 20 kalimat uji buatan tim.

Jalankan (mode aturan, tanpa kunci API):
    python eval_recommender.py

Opsi:
    --llm            tambahkan konfigurasi D (aturan + Gemini). Perlu GEMINI_API_KEY di .env atau variabel lingkungan
                     dan paket google-genai. Jika tidak tersedia, konfigurasi D dilewati dengan pesan penjelasan.
    --jeda DETIK     jeda antar panggilan Gemini agar tidak kena batas laju tier gratis (bawaan 1.0)
    --simpan BERKAS  simpan keluaran ke berkas teks, mis. --simpan eval_recommender_output.txt

Konfigurasi yang dibandingkan (metrik dan kalimat uji sama):
    A. Terpopuler saja: mengabaikan teks, selalu varian dengan porsi penjualan tertinggi (baseline)
    B. Aturan tanpa penanganan negasi
    C. Aturan lengkap (konfigurasi yang dipakai)
    D. Aturan + Gemini (opsional, --llm)

Metrik:
    Hit@3          minimal satu varian yang sesuai ada di 3 teratas
    Top-1          varian teratas termasuk yang sesuai
    Pelanggaran@k  varian yang ingin dihindari pelanggan masih muncul di k teratas
                   (hanya dihitung pada kalimat bernegasi; lebih kecil lebih baik)

Keterbatasan (baca sebelum mengutip angka):
    * Hanya 20 kalimat uji, ditulis penulis, bukan ucapan pelanggan nyata.
    * Varian yang dianggap "sesuai" ditetapkan penulis dari deskripsi rasa yang diberikan UMKM,
      sehingga hasil menunjukkan kesesuaian dengan pemetaan tim, bukan kepuasan pelanggan.
    * Konfigurasi D bergantung pada layanan eksternal sehingga hasilnya dapat berubah antar run;
      jumlah kalimat yang benar-benar dijawab AI (bukan fallback aturan) dilaporkan terpisah.
"""
import argparse
import io
import os
import re
import sys
import time
from contextlib import redirect_stdout

ARGS_PARSER = argparse.ArgumentParser(description="Evaluasi rekomendasi varian (20 kalimat uji)")
ARGS_PARSER.add_argument("--llm", action="store_true", help="tambahkan konfigurasi D: aturan + Gemini")
ARGS_PARSER.add_argument("--jeda", type=float, default=1.0, help="jeda antar panggilan Gemini (detik)")
ARGS_PARSER.add_argument("--simpan", metavar="BERKAS", help="simpan keluaran ke berkas teks")

# Mode aturan dipakai secara bawaan; --llm mengaktifkannya kembali hanya untuk konfigurasi D.
os.environ.setdefault("JF_USE_LLM", "0")
import recommender as R  # noqa: E402

MANGGA, ALPUKAT, JAMBU, NAGA, MELON = "Jus Mangga", "Jus Alpukat", "Jus Jambu", "Jus Buah Naga", "Jus Melon"
PM, ACM = "Pinky Mango", "Avocado Choco Melt"
MANIS = {MANGGA, MELON, PM, ACM, JAMBU}

# (kalimat, varian sesuai, varian yang dihindari)
CASES = [
    ("yang manis dan segar", {MANGGA, MELON, JAMBU, PM}, set()),
    ("creamy dan kental", {ALPUKAT, ACM, JAMBU}, set()),
    ("yang ada asam-asamnya sedikit", {JAMBU}, set()),
    ("yang bikin hidrasi", {NAGA}, set()),
    ("yang coklat", {ACM}, set()),
    ("yang ada susu strawberry", {PM}, set()),
    ("yang tropis", {MANGGA, JAMBU}, set()),
    ("yang juicy", {MELON, JAMBU}, set()),
    ("yang berserat dan lembut", {ALPUKAT}, set()),
    ("kental dan lembut", {ALPUKAT}, set()),
    ("buat yang suka coklat dan alpukat", {ACM}, set()),
    ("manis dan creamy", {ACM, PM}, set()),
    ("yang ringan aja", {NAGA, MANGGA, MELON}, set()),
    ("yang seger-seger", {NAGA, MANGGA, MELON, JAMBU}, set()),
    ("manis tapi tidak asam", {MANGGA, MELON, PM, ACM}, {JAMBU}),
    ("gak mau yang asam, mau yang segar", {MANGGA, NAGA, MELON}, {JAMBU}),
    ("segar tidak terlalu manis", {NAGA, ALPUKAT}, {MANGGA, MELON, PM, ACM}),
    ("yang gak creamy dong", {MANGGA, NAGA, MELON, JAMBU, PM}, {ALPUKAT, ACM}),
    ("not too sweet please", {NAGA, ALPUKAT}, {MANGGA, MELON, PM, ACM}),
    ("segerrr", {NAGA, MANGGA, MELON, JAMBU}, set()),
]


def top3(config, text, extractor=None):
    """Kembalikan (3 nama varian teratas, sumber_tag)."""
    if config == "A":
        porsi = {v["nama"]: (v.get("porsi_penjualan") or 0) for v in R.load_catalog()}
        return [n for n, _ in sorted(porsi.items(), key=lambda x: -x[1])][:3], "-"
    r = R.recommend(jumlah_orang=5, jenis_acara="uji", preferensi_rasa=text, tag_extractor=extractor)
    return [x["nama"] for x in r["rekomendasi"]], r.get("sumber_tag", "aturan")


def run(config, extractor=None, jeda=0.0):
    hit = top1 = 0
    viol = viol1 = n_avoid = n_ai = 0
    detail = []
    for text, ok, avoid in CASES:
        t, sumber = top3(config, text, extractor)
        if extractor is not None and jeda:
            time.sleep(jeda)
        n_ai += sumber == "ai"
        h = bool(set(t) & ok)
        t1 = t[0] in ok
        hit += h
        top1 += t1
        v = None
        if avoid:
            n_avoid += 1
            v = bool(set(t) & avoid)
            viol += v
            viol1 += t[0] in avoid
        detail.append((text, t, h, t1, v, sumber))
    return {"hit": hit, "top1": top1, "viol": viol, "viol1": viol1, "n_avoid": n_avoid, "n_ai": n_ai, "detail": detail}


def siapkan_gemini():
    """Kembalikan (extractor, alasan). extractor None bila Gemini tidak dapat dipakai."""
    os.environ["JF_USE_LLM"] = "1"
    try:
        import llm_extractor
        try:
            llm_extractor.load_env()
        except Exception:
            pass
        return llm_extractor.get_extractor_with_reason()
    except Exception as e:  # impor gagal, dsb.
        return None, f"lapisan Gemini tidak dapat dimuat ({type(e).__name__})"


def laporan(args):
    n = len(CASES)
    orig = R.NEGASI
    rows = {}
    labels = {"A": "A. Terpopuler saja (tanpa teks)", "B": "B. Aturan tanpa negasi", "C": "C. Aturan lengkap (dipakai)",
              "D": "D. Aturan + Gemini (opsional)"}
    for cfg in "ABC":
        R.NEGASI = re.compile(r"(?!x)x") if cfg == "B" else orig
        rows[cfg] = run(cfg)
    R.NEGASI = orig

    catatan_d = None
    if args.llm:
        extractor, alasan = siapkan_gemini()
        if extractor is None:
            catatan_d = f"Konfigurasi D dilewati: {alasan}"
        else:
            rows["D"] = run("D", extractor, args.jeda)

    n_neg = rows["C"]["n_avoid"]
    print(f"=== Evaluasi rekomendasi: {n} kalimat uji, {n_neg} di antaranya bernegasi ===")
    print(f"{'Konfigurasi':36s} {'Hit@3':>8s} {'Top-1':>8s} {'Pelanggaran@1':>15s} {'Pelanggaran@3':>15s}")
    for cfg, r in rows.items():
        print(f"{labels[cfg]:36s} {r['hit']/n:8.2f} {r['top1']/n:8.2f} {r['viol1']/n_neg:15.2f} {r['viol']/n_neg:15.2f}")
    if catatan_d:
        print("\n" + catatan_d)
    if "D" in rows:
        print(f"\nKonfigurasi D: {rows['D']['n_ai']} dari {n} kalimat dijawab AI (sumber_tag = ai); "
              f"sisanya kembali ke aturan karena AI gagal, lambat, atau tidak menghasilkan tag valid.")

    for cfg in ("C", "D"):
        if cfg not in rows:
            continue
        print(f"\nRincian konfigurasi {labels[cfg]}:")
        for text, t, h, t1, v, sumber in rows[cfg]["detail"]:
            flag = "OK   " if h else "GAGAL"
            extra = f"  pelanggaran={v}" if v is not None else ""
            sb = f" [{sumber}]" if cfg == "D" else ""
            print(f"  [{flag}] top1={'ya ' if t1 else 'tdk'}  {text!r} -> {t}{sb}{extra}")

    print("\nCatatan: 20 kalimat uji buatan penulis; varian 'sesuai' ditetapkan dari deskripsi rasa UMKM. "
          "Bukan ucapan pelanggan nyata.")


if __name__ == "__main__":
    args = ARGS_PARSER.parse_args()
    buf = io.StringIO()
    with redirect_stdout(buf):
        laporan(args)
    out = buf.getvalue()
    sys.stdout.write(out)
    if args.simpan:
        with open(args.simpan, "w", encoding="utf-8") as f:
            f.write(out)
        print(f"\n(Keluaran disimpan ke {args.simpan})")
