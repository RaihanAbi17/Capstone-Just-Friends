"""Periksa ekspor CSV rekap pesanan dari website.

Pemakaian:  python check_orders.py rekap-pesanan-justfriends.csv
"""
import sys

from order_checker import analyze, orders_from_csv

if len(sys.argv) < 2:
    sys.exit(__doc__)

orders = orders_from_csv(sys.argv[1])
res = analyze(orders)
print(f"{res['total_pesanan']} pesanan diperiksa.\n")
for key, title in (("ganda", "Kemungkinan ganda"), ("tidak_wajar", "Jumlah/isi tidak wajar")):
    print(f"== {title}: {len(res[key])}")
    for f in res[key]:
        rel = f" (mirip {f['terkait']})" if f["terkait"] else ""
        print(f"  - {f['order_id']}{rel} [{f['tingkat']}, skor {f['skor']}]: " + "; ".join(f["alasan"]))
print("\n" + res["catatan"])
