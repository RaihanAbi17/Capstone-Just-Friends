"""
Pendeteksi Pesanan Ganda / Tidak Wajar - Just Friends (A26-CS235)

Prinsip (sesuai Project Plan):
- Hanya MEMBERI PENANDA untuk ditinjau tim. Tidak menghapus, membatalkan, atau mengubah pesanan.
- Berbasis aturan (tanpa model AI dan tanpa layanan eksternal), jadi nama/nomor pelanggan tidak keluar dari sistem.
- Alur pemesanan tidak boleh gagal karena pendeteksi: gunakan periksa_pesanan_aman() dari backend.

Bentuk satu pesanan (dict):
    {"id": "JF-0012", "nama": "...", "nomor_wa": "0812...", "varian": "Mangga, Melon" atau ["Mangga", "Melon"],
     "jumlah": 20, "peruntukan": "...", "catatan": "...", "waktu": "2026-12-05 08:00" / datetime}

Bentuk hasil per pesanan:
    {"order_id", "perlu_ditinjau": bool, "flag": ["duplikat"|"mirip"|"jumlah_tidak_wajar"],
     "label": [teks untuk halaman rekap], "alasan": [...], "order_terkait": [...]}
"""
import re
import statistics
from datetime import datetime
from difflib import SequenceMatcher

# =====================================================================
# KONFIGURASI -- ambang di bawah adalah ASUMSI TIM, perlu disesuaikan dengan hasil evaluasi dan
# informasi bulk order yang dikonfirmasi PIC (Sandy Abdillah).
# =====================================================================
KONFIG_DEFAULT = {
    "jendela_duplikat_menit": 30,    # pesanan identik dalam rentang ini dianggap kemungkinan ganda (misalnya klik kirim 2x)
    "jendela_mirip_menit": 120,      # rentang untuk pesanan yang mirip (bukan identik)
    "ambang_nama_mirip": 0.85,       # kemiripan nama minimum untuk kasus nomor berbeda 1 digit (salah ketik nomor)
    "ambang_nama_sama": 0.90,        # kemiripan nama minimum untuk kasus nama (hampir) sama tapi nomor berbeda
    "maks_beda_digit_nomor": 1,      # selisih digit nomor yang dianggap salah ketik
    "maks_wajar_botol": 250,         # ASUMSI: jumlah di atas ini dianggap tidak wajar (konfirmasi PIC)
    "min_riwayat_statistik": 30,     # aturan statistik (IQR) aktif jika riwayat pesanan >= angka ini
    "pengali_iqr": 3.0,              # batas atas = Q3 + pengali * IQR (outlier ekstrem)
}

LABEL = {
    "duplikat": "Kemungkinan pesanan ganda",
    "mirip": "Mirip pesanan lain",
    "jumlah_tidak_wajar": "Jumlah tidak wajar",
}


# ---------------------------------------------------------------------
# Normalisasi
# ---------------------------------------------------------------------
def normalisasi_nomor(nomor):
    """Ubah ke format 62xxxxxxxx. Kembalikan '' jika bukan nomor yang masuk akal."""
    d = re.sub(r"\D", "", str(nomor or ""))
    if d.startswith("62"):
        pass
    elif d.startswith("0"):
        d = "62" + d[1:]
    elif d.startswith("8"):
        d = "62" + d
    return d if 10 <= len(d) <= 15 else ""


def normalisasi_nama(nama):
    s = re.sub(r"[^a-z0-9 ]", " ", str(nama or "").lower())
    return " ".join(s.split())


def normalisasi_varian(v):
    """Kembalikan himpunan nama varian (huruf kecil), abaikan jumlah seperti 'x10' dan urutan."""
    if isinstance(v, (list, tuple, set, frozenset)):
        bagian = [str(x) for x in v]
    else:
        bagian = re.split(r"[,;]", str(v or ""))
    hasil = set()
    for b in bagian:
        b = re.sub(r"\bx\s*\d+\b", " ", b.lower())
        b = " ".join(re.sub(r"[^a-z ]", " ", b).split())
        if b:
            hasil.add(b)
    return frozenset(hasil)


def kemiripan_nama(a, b):
    """Skor 0..1. Mengambil yang tertinggi antara urutan asli dan urutan kata yang disortir."""
    a, b = normalisasi_nama(a), normalisasi_nama(b)
    if not a or not b:
        return 0.0
    r1 = SequenceMatcher(None, a, b).ratio()
    r2 = SequenceMatcher(None, " ".join(sorted(a.split())), " ".join(sorted(b.split()))).ratio()
    return max(r1, r2)


def _levenshtein(a, b):
    if a == b:
        return 0
    if abs(len(a) - len(b)) > 3:
        return 99
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def _waktu(w):
    if isinstance(w, datetime):
        return w
    return datetime.fromisoformat(str(w))


def _jumlah_valid(j):
    return isinstance(j, (int, float)) and not isinstance(j, bool) and j > 0


# ---------------------------------------------------------------------
# Pemeriksaan satu pesanan terhadap pesanan yang lebih lama
# ---------------------------------------------------------------------
def periksa_pesanan(order, pembanding=(), riwayat_jumlah=None, konfig=None):
    """Periksa `order` terhadap daftar pesanan lama (`pembanding`). Tidak mengubah data masukan."""
    cfg = {**KONFIG_DEFAULT, **(konfig or {})}
    flag, alasan, terkait = [], [], []

    def tambah(f, teks, rid=None):
        if f not in flag:
            flag.append(f)
        alasan.append(teks)
        if rid is not None and rid not in terkait:
            terkait.append(rid)

    oid = order.get("id")
    t = _waktu(order.get("waktu"))
    nomor = normalisasi_nomor(order.get("nomor_wa"))
    varian = normalisasi_varian(order.get("varian"))
    jumlah = order.get("jumlah")

    # --- A. ganda / mirip terhadap pesanan yang lebih lama ---
    for o in pembanding:
        rid = o.get("id")
        if rid == oid:
            continue
        selisih = (t - _waktu(o.get("waktu"))).total_seconds() / 60
        if selisih < 0:
            continue  # hanya bandingkan dengan pesanan yang lebih lama
        nomor2 = normalisasi_nomor(o.get("nomor_wa"))
        sama_nomor = bool(nomor) and nomor == nomor2
        dekat_nomor = bool(nomor) and bool(nomor2) and nomor != nomor2 and _levenshtein(nomor, nomor2) <= cfg["maks_beda_digit_nomor"]
        sama_varian = bool(varian) and varian == normalisasi_varian(o.get("varian"))
        sama_jumlah = _jumlah_valid(jumlah) and jumlah == o.get("jumlah")
        sim = kemiripan_nama(order.get("nama"), o.get("nama"))
        menit = f"{selisih:.0f} menit"

        if sama_nomor and sama_varian and sama_jumlah and selisih <= cfg["jendela_duplikat_menit"]:
            tambah("duplikat", f"Nomor, varian, dan jumlah sama dengan {rid} (selisih {menit}).", rid)
        elif selisih <= cfg["jendela_mirip_menit"] and sama_nomor and sama_varian:
            tambah("mirip", f"Nomor dan varian sama dengan {rid}, jumlah {'sama' if sama_jumlah else 'berbeda'} (selisih {menit}).", rid)
        elif selisih <= cfg["jendela_mirip_menit"] and dekat_nomor and sim >= cfg["ambang_nama_mirip"] and sama_varian and sama_jumlah:
            tambah("mirip", f"Nama mirip dan nomor hanya beda 1 digit dari {rid}; varian dan jumlah sama (selisih {menit}).", rid)
        elif selisih <= cfg["jendela_duplikat_menit"] and sim >= cfg["ambang_nama_sama"] and sama_varian and sama_jumlah:
            tambah("mirip", f"Nama (hampir) sama dengan {rid} tetapi nomor berbeda; varian dan jumlah sama (selisih {menit}).", rid)

    # --- B. jumlah tidak wajar ---
    if not _jumlah_valid(jumlah):
        tambah("jumlah_tidak_wajar", f"Jumlah tidak valid ({jumlah}).")
    elif jumlah > cfg["maks_wajar_botol"]:
        tambah("jumlah_tidak_wajar", f"Jumlah {jumlah} botol melebihi batas wajar {cfg['maks_wajar_botol']} botol.")
    elif riwayat_jumlah and len(riwayat_jumlah) >= cfg["min_riwayat_statistik"]:
        q1, _, q3 = statistics.quantiles(riwayat_jumlah, n=4, method="inclusive")
        batas = q3 + cfg["pengali_iqr"] * (q3 - q1)
        if jumlah > batas and jumlah >= 2 * statistics.median(riwayat_jumlah):
            tambah("jumlah_tidak_wajar", f"Jumlah {jumlah} botol jauh di atas pola pesanan sebelumnya (batas statistik {batas:.0f}).")

    return {
        "order_id": oid,
        "perlu_ditinjau": bool(flag),
        "flag": flag,
        "label": [LABEL[f] for f in flag],
        "alasan": alasan,
        "order_terkait": terkait,
    }


def periksa_pesanan_aman(order, pembanding=(), riwayat_jumlah=None, konfig=None):
    """Versi untuk backend: tidak pernah melempar error, sehingga alur pemesanan tidak terganggu."""
    try:
        return periksa_pesanan(order, pembanding, riwayat_jumlah, konfig)
    except Exception as e:  # data waktu rusak, field hilang, dll.
        return {
            "order_id": (order or {}).get("id") if isinstance(order, dict) else None,
            "perlu_ditinjau": False,
            "flag": [],
            "label": [],
            "alasan": [],
            "order_terkait": [],
            "error": f"gagal diperiksa ({type(e).__name__})",
        }


def periksa_semua(daftar_order, konfig=None):
    """Periksa banyak pesanan secara berurutan waktu (untuk halaman rekap). Hasil terurut menurut waktu."""
    urut = sorted(daftar_order, key=lambda o: _waktu(o.get("waktu")))
    hasil, riwayat, jumlah_lama = [], [], []
    for o in urut:
        hasil.append(periksa_pesanan(o, riwayat, jumlah_lama, konfig))
        riwayat.append(o)
        if _jumlah_valid(o.get("jumlah")):
            jumlah_lama.append(o["jumlah"])
    return hasil
