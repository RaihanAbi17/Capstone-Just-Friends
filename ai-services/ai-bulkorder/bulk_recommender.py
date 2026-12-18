"""
Rekomendasi Paket Bulk Order - Just Friends (A26-CS235)
Pendekatan: berbasis aturan (tanpa model AI), sehingga alur utama tidak bergantung pada layanan eksternal.
Input : jumlah tamu, jenis acara, budget, preferensi rasa (opsional)
Output: kombinasi varian + jumlah botol yang tidak melebihi budget, siap diteruskan ke formulir.
"""
import math
MENU = {
    # harga: Rp/botol | rasa: tag untuk pemetaan preferensi | bobot: porsi dasar (mangga = favorit)
    "Mangga":     {"harga": 11000, "rasa": {"manis", "tropical", "segar"},        "bobot": 3.0},
    "Alpukat":    {"harga": 13000, "rasa": {"creamy", "kental"},     "bobot": 2.0},
    "Jambu":      {"harga": 11000, "rasa": {"segar", "asam", "manis"},         "bobot": 2.0},
    "Buah Naga":  {"harga": 11000, "rasa": {"segar", "ringan"},       "bobot": 2.0},
    "Melon":      {"harga": 11000, "rasa": {"manis", "segar"},       "bobot": 2.0},
    "Avocado Choco melt":    {"harga": 15000, "rasa": {"creamy", "rich", "chocolatey"}, "bobot": 2.0},
    "Pinky Mango": {"harga": 15000, "rasa": {"manis", "creamy", "asam"},      "bobot": 2.0}
}

# Botol per tamu menurut jenis acara
BOTOL_PER_TAMU = {
    "syukuran": 1.2,
    "bingkisan": 1.2,
    "arisan/keluarga": 1.2,
    "bakti sosial/komunitas": 1.2,
    "pernikahan": 1.2,
    "lainnya": 1.0,
}
BUFFER = 0.10          # cadangan botol 10%
MIN_BULK_ORDER = 20    # minimum bulk order
BOOST_PREFERENSI = 1.0 # tambahan bobot per tag rasa yang cocok dengan preferensi


def rp(x):
    return "Rp" + f"{x:,.0f}".replace(",", ".")


def _allocate(total, weights):
    """Bagi `total` botol sesuai bobot memakai metode largest remainder."""
    s = sum(weights.values())
    raw = {k: total * w / s for k, w in weights.items()}
    counts = {k: int(math.floor(v)) for k, v in raw.items()}
    sisa = total - sum(counts.values())
    for k in sorted(raw, key=lambda x: raw[x] - counts[x], reverse=True)[:sisa]:
        counts[k] += 1
    return counts


def _validate(guests, budget):
    if not isinstance(guests, int) or isinstance(guests, bool) or guests <= 0:
        raise ValueError("Jumlah tamu harus bilangan bulat > 0.")
    if not isinstance(budget, (int, float)) or isinstance(budget, bool) or budget <= 0:
        raise ValueError("Budget harus angka > 0.")


# --- Konfigurasi tambahan (ASUMSI TIM, boleh disesuaikan) ---
MAKS_VARIAN = 4              # maksimal jenis varian dalam satu paket, agar pesanan tidak terpecah ke terlalu banyak rasa
MIN_BOTOL_PER_VARIAN = 3     # minimal botol untuk setiap varian yang dipilih (kecuali paket hanya 1 varian)
NAIKKAN_KE_MIN_BULK = False  # True = botol dinaikkan sampai MIN_BULK_ORDER bila budget cukup; False = hanya diberi catatan


def _pilih_varian(menu, weights, k, urut):
    """Pilih k varian. urut='preferensi': bobot tertinggi dulu (seri -> urutan di MENU).
    urut='termurah': harga terendah dulu (seri -> bobot tertinggi, lalu urutan di MENU)."""
    if urut == "preferensi":
        kunci = lambda v: -weights[v]
    else:
        kunci = lambda v: (menu[v]["harga"], -weights[v])
    return sorted(menu, key=kunci)[:k]   # sorted stabil: seri mengikuti urutan penulisan di MENU


def _susun(menu, weights, n, urut):
    """Bagi n botol ke maksimal MAKS_VARIAN varian. Jumlah varian dikurangi bila ada varian < MIN_BOTOL_PER_VARIAN."""
    for k in range(min(MAKS_VARIAN, len(menu)), 0, -1):
        pilih = _pilih_varian(menu, weights, k, urut)
        counts = _allocate(n, {v: weights[v] for v in pilih})
        if k == 1 or min(counts.values()) >= MIN_BOTOL_PER_VARIAN:
            return counts


def _cari_komposisi(menu, weights, target, batas_bawah, budget):
    """Cari komposisi dengan botol sebanyak mungkin (target ke batas_bawah) yang tidak melebihi budget.
    Coba dulu varian sesuai preferensi, lalu varian termurah. Kembalikan (counts, urut) atau (None, None)."""
    def total(c):
        return sum(n * menu[v]["harga"] for v, n in c.items())

    for urut in ("preferensi", "termurah"):
        if total(_susun(menu, weights, batas_bawah, urut)) > budget:
            continue
        lo, hi = batas_bawah, target          # pencarian biner: n terbesar yang masih muat di budget
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if total(_susun(menu, weights, mid, urut)) <= budget:
                lo = mid
            else:
                hi = mid - 1
        return _susun(menu, weights, lo, urut), urut
    return None, None


def recommend_package(guests, event_type, budget, preferences=None, menu=None, naikkan_ke_min_bulk=None):
    """Hasilkan rekomendasi paket bulk order. Hanya memakai varian & harga di `menu`."""
    menu = menu or MENU
    naikkan = NAIKKAN_KE_MIN_BULK if naikkan_ke_min_bulk is None else naikkan_ke_min_bulk
    _validate(guests, budget)
    catatan = []

    def harga(v):
        return menu[v]["harga"]

    # 1) jenis acara
    event = (event_type or "").strip().lower()
    if event not in BOTOL_PER_TAMU:
        catatan.append(f"Jenis acara '{event_type}' tidak dikenali, memakai aturan umum ('lainnya').")
        event = "lainnya"

    # 2) kebutuhan botol
    target = math.ceil(guests * BOTOL_PER_TAMU[event] * (1 + BUFFER))
    batas_bawah = guests  # minimal 1 botol per tamu

    # 3) bobot varian + boost preferensi rasa
    prefs = {p.strip().lower() for p in (preferences or []) if p and p.strip()}
    weights = {}
    for v, d in menu.items():
        cocok = len(prefs & d["rasa"])
        weights[v] = d["bobot"] * (1 + BOOST_PREFERENSI * cocok)
    if prefs and not any(prefs & d["rasa"] for d in menu.values()):
        catatan.append("Preferensi rasa tidak cocok dengan tag rasa yang ada, memakai porsi standar.")

    # 4) susun komposisi yang muat di budget
    counts, urut, target_dipakai = None, None, target
    if naikkan and MIN_BULK_ORDER > guests:
        target_dipakai = max(target, MIN_BULK_ORDER)
        counts, urut = _cari_komposisi(menu, weights, target_dipakai, MIN_BULK_ORDER, budget)
        if counts is None:
            target_dipakai = target
            catatan.append("Budget tidak cukup untuk mencapai minimum bulk order, jumlah botol mengikuti kebutuhan tamu.")
    if counts is None:
        counts, urut = _cari_komposisi(menu, weights, target_dipakai, batas_bawah, budget)

    if counts is None:   # budget kurang dari 1 botol per tamu bahkan dengan varian termurah
        termurah = min(menu, key=lambda v: (harga(v), -weights[v]))
        counts = {termurah: guests}
        catatan.append(
            f"Budget belum cukup untuk 1 botol/tamu. Minimal sekitar {rp(guests * harga(termurah))} "
            f"untuk {guests} tamu dengan varian termurah."
        )
    else:
        n_akhir = sum(counts.values())
        if urut == "termurah":
            catatan.append("Komposisi disesuaikan ke varian yang lebih terjangkau agar tidak melebihi budget.")
        elif n_akhir < target_dipakai:
            catatan.append(f"Jumlah botol disesuaikan menjadi {n_akhir} agar tidak melebihi budget.")

    items = [
        {"varian": v, "jumlah": n, "harga_satuan": harga(v), "subtotal": n * harga(v)}
        for v, n in sorted(counts.items(), key=lambda kv: kv[1], reverse=True) if n > 0
    ]
    total_botol = sum(i["jumlah"] for i in items)
    total_harga = sum(i["subtotal"] for i in items)
    dalam_budget = total_harga <= budget

    # 5) minimum bulk order (data terkonfirmasi PIC)
    memenuhi_min_bulk = total_botol >= MIN_BULK_ORDER
    if not memenuhi_min_bulk:
        kurang = MIN_BULK_ORDER - total_botol
        biaya = kurang * min(i["harga_satuan"] for i in items)
        terjangkau = "masih terjangkau dalam budget" if dalam_budget and biaya <= budget - total_harga else "melebihi budget"
        catatan.append(
            f"Jumlah botol ({total_botol}) di bawah minimum bulk order ({MIN_BULK_ORDER} botol). "
            f"Tambahan {kurang} botol (sekitar {rp(biaya)} dengan varian terpilih termurah, {terjangkau}) "
            f"diperlukan untuk mencapai minimum."
        )
    if total_botol < guests:
        catatan.append("Jumlah botol kurang dari jumlah tamu.")

    return {
        "input": {"jumlah_tamu": guests, "jenis_acara": event, "budget": budget, "preferensi": sorted(prefs)},
        "paket": items,
        "total_botol": total_botol,
        "total_harga": total_harga,
        "sisa_budget": budget - total_harga,
        "dalam_budget": dalam_budget,
        "min_bulk_order": MIN_BULK_ORDER,
        "memenuhi_min_bulk": memenuhi_min_bulk,
        "catatan": catatan,
        "prefill_formulir": {
            "varian": ", ".join(f"{i['varian']} x{i['jumlah']}" for i in items),
            "jumlah": total_botol,
            "peruntukan": event,
        },
    }
