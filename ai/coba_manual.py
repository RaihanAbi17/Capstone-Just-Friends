"""Uji coba interaktif rekomendasi varian di terminal.

Jalankan:  python coba_manual.py          (aturan saja)
           python coba_manual.py --llm    (aturan + LLM, butuh ANTHROPIC_API_KEY)
Kosongkan 'jumlah orang' lalu Enter untuk keluar.
"""
import sys
from recommender import recommend
from llm_extractor import get_extractor_with_reason

USE_LLM = "--llm" in sys.argv
extractor = None
if USE_LLM:
    extractor, alasan = get_extractor_with_reason()
    print(f"LLM aktif: {alasan}\n" if extractor else f"LLM TIDAK aktif: {alasan}\nMemakai aturan saja.\n")
else:
    print("Mode aturan saja. Jalankan 'python coba_manual.py --llm' untuk memakai Gemini.\n")

while True:
    n = input("Jumlah orang (kosong = keluar): ").strip()
    if not n:
        break
    if not n.isdigit() or int(n) <= 0:
        print("  -> isi angka lebih dari 0\n")
        continue
    acara = input("Jenis acara (boleh kosong): ").strip()
    pref = input("Preferensi rasa (boleh kosong): ").strip()
    gula = input("Kadar gula [normal/kurang_manis/tanpa_gula_tambahan] (boleh kosong): ").strip() or None
    try:
        out = recommend(int(n), acara, pref, kadar_gula=gula, tag_extractor=extractor)
    except ValueError as e:
        print(f"  -> input tidak valid: {e}\n")
        continue
    print(f"\nTag diinginkan : {out['input']['tag_terdeteksi'] or '-'}")
    print(f"Tag dihindari  : {out['input']['tag_dihindari'] or '-'}")
    print(f"Sumber tag     : {out['sumber_tag']}")
    for i, r in enumerate(out["rekomendasi"], 1):
        print(f"  {i}. {r['nama']:<20} Rp{r['harga']:>6,}  skor {r['skor']:<5}  {'; '.join(r['alasan'])}")
    if out["bulk"]:
        print(f"Bulk: {out['catatan_bulk']}  Saran porsi (%): {out['porsi_saran_persen']}")
    if "catatan_mix" in out:
        print(f"Catatan: {out['catatan_mix']}")
    print()
