"""Uji skenario pendeteksi pesanan ganda dan jumlah tidak wajar.

Jalankan:  python coba_ganda.py
Tiap skenario berisi beberapa pesanan dummy dan hasil yang DIHARAPKAN. Program mencetak apakah hasil sistem
sesuai harapan. Ubah isi SKENARIO di bawah untuk mencoba kasusmu sendiri.
"""
from datetime import datetime, timedelta

from order_checker import Order, analyze

T0 = datetime(2026, 11, 6, 10, 0)


def o(id, name="Nadia Putri", phone="081200000001", menit=0, hari=0, items=None):
    return Order(id, name, phone, T0 + timedelta(minutes=menit, days=hari),
                 items if items is not None else {"alpukat": 2, "melon": 1})


# (judul, daftar pesanan, ID yang diharapkan "ganda", ID yang diharapkan "tidak wajar", catatan)
SKENARIO = [
    ("1. Pesanan persis sama dikirim dua kali (3 menit)",
     [o("A"), o("B", menit=3)], {"B"}, set(), ""),
    ("2. Dikirim ulang dengan nomor beda format dan nama salah ketik",
     [o("A"), o("B", name="Nadya Putri", phone="+62 812-0000-0001", menit=6)], {"B"}, set(), ""),
    ("3. Pelanggan langganan memesan lagi di PO berikutnya (14 hari)",
     [o("A"), o("B", hari=14)], set(), set(), "Bukan ganda"),
    ("4. Dua orang berbeda memesan isi yang sama",
     [o("A"), o("B", name="Rizky Pratama", phone="085700000009", menit=5)], set(), set(), "Bukan ganda"),
    ("5. Pelanggan sama menambah pesanan dengan isi berbeda (10 menit)",
     [o("A"), o("B", menit=10, items={"mangga": 1})], set(), set(), "Bukan ganda"),
    ("6. Pelanggan baru langsung memesan 90 botol",
     [o("A", items={"mangga": 90})], set(), {"A"}, ""),
    ("7. Salah ketik nol: biasa 2 botol, tiba-tiba 30 botol satu varian",
     [o("A", items={"mangga": 2}), o("B", hari=14, items={"mangga": 2}), o("C", hari=28, items={"mangga": 30})],
     set(), {"C"}, ""),
    ("8. Pelanggan bulk langganan memesan jumlah biasa (35 botol, campur 5 varian)",
     [o(i, name="Risyad", phone="085700000003", hari=d, items={"mangga": 13, "alpukat": 12, "jambu": 2, "buah_naga": 7, "melon": 1})
      for i, d in (("A", 0), ("B", 14), ("C", 28))], set(), set(), "Tidak boleh ditandai"),
    ("9. Isi pesanan kosong",
     [o("A", items={})], set(), {"A"}, ""),
    ("10. KASUS SULIT: pelanggan memesan isi sama lagi 10 menit kemudian untuk temannya",
     [o("A"), o("B", menit=10)], {"B"}, set(),
     "Sah, tapi secara data mirip ganda. Ditandai 'perlu dicek'. Ini keterbatasan yang diketahui."),
]


def main():
    sesuai = 0
    for judul, orders, harap_ganda, harap_unu, catatan in SKENARIO:
        hasil = analyze(orders)
        ganda = {f["order_id"] for f in hasil["ganda"]}
        unu = {f["order_id"] for f in hasil["tidak_wajar"]}
        ok = ganda == harap_ganda and unu == harap_unu
        sesuai += ok
        print(f"{'✅' if ok else '❌'} {judul}")
        for f in hasil["ganda"] + hasil["tidak_wajar"]:
            print(f"     ditandai {f['order_id']} ({f['jenis']}, skor {f['skor']}): " + "; ".join(f["alasan"]))
        if not (hasil["ganda"] or hasil["tidak_wajar"]):
            print("     tidak ada yang ditandai")
        if not ok:
            print(f"     DIHARAPKAN ganda={sorted(harap_ganda)} tidak_wajar={sorted(harap_unu)}; HASIL ganda={sorted(ganda)} tidak_wajar={sorted(unu)}")
        if catatan:
            print(f"     catatan: {catatan}")
    print(f"\n{sesuai} dari {len(SKENARIO)} skenario sesuai harapan.")


if __name__ == "__main__":
    main()
