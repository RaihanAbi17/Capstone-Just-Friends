"""Data pesanan SINTETIS berlabel untuk menguji pendeteksi (tanpa data pelanggan asli).

Pola dasar meniru laporan PO Just Friends: kebanyakan pesanan 1-2 botol, ada pelanggan langganan yang
memesan lagi di PO berikutnya (BUKAN ganda), dan segelintir pelanggan bulk yang memesan puluhan botol tiap PO.
Anomali disisipkan dengan label sehingga akurasi bisa diukur. Hasil di data sintetis menunjukkan kemampuan
membedakan skenario yang dirancang, bukan jaminan akurasi di data nyata.
"""
from __future__ import annotations

import random
from datetime import datetime, timedelta

from order_checker import Order

FIRST = ["Nadia", "Andi", "Sarah", "Rizky", "Dinda", "Fajar", "Alya", "Rafi", "Salsa", "Bima", "Putri", "Dewi", "Agus",
         "Lina", "Hadi", "Maya", "Doni", "Citra", "Eko", "Fitri", "Gilang", "Hana", "Indra", "Jihan", "Kevin", "Laras",
         "Mira", "Nanda", "Okta", "Prita", "Qori", "Rina", "Sinta", "Tegar", "Umar", "Vina", "Wawan", "Yuni", "Zaki", "Tari"]
LAST = ["Pratama", "Saputra", "Wijaya", "Lestari", "Hidayat", "Kusuma", "Permata", "Utami", "Nugroho", "Santoso",
        "Rahayu", "Firmansyah", "Maharani", "Akbar", "Setiawan", "Ramadhan", "Anggraini", "Purnama"]
HONOR = ["", "", "", "Kak ", "Bang ", "Ibu ", "Mas "]
WEIGHTS = {"mangga": 0.37, "alpukat": 0.27, "jambu": 0.20, "buah_naga": 0.16}
EXTRA = ["melon", "pinky_mango", "avocado_choco_melt"]
HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]


class _Customer:
    def __init__(self, rng, kind, idx):
        self.kind = kind
        self.name = rng.choice(HONOR) + rng.choice(FIRST) + (f" {rng.choice(LAST)}" if rng.random() < 0.6 else "")
        self.name += "" if idx < 0 else ""
        self.phone = "0812" + "".join(str(rng.randrange(10)) for _ in range(8))
        self.fav = rng.choices(list(WEIGHTS), weights=WEIGHTS.values())[0]
        self.qty = rng.choice([1, 1, 2])
        self.bulk_mix = rng.sample(list(WEIGHTS) + ["melon"], k=4)
        self.bulk_total = rng.randint(22, 45)


def _casual_items(rng):
    items = {}
    for _ in range(rng.choices([1, 2], weights=[0.8, 0.2])[0]):
        v = rng.choices(list(WEIGHTS) + EXTRA, weights=list(WEIGHTS.values()) + [0.05, 0.05, 0.04])[0]
        items[v] = items.get(v, 0) + rng.choices([1, 2, 3], weights=[0.7, 0.25, 0.05])[0]
    return items


def _bulk_items(rng, c):
    parts = [rng.random() + 0.3 for _ in c.bulk_mix]
    total = c.bulk_total + rng.randint(-3, 3)
    items = {v: max(1, round(total * p / sum(parts))) for v, p in zip(c.bulk_mix, parts)}
    return items


def generate(seed: int = 7, n_casual: int = 70, n_regular: int = 22, n_bulk: int = 5, n_po: int = 7):
    """Kembalikan (orders, labels). labels[id] = {duplicate, dup_type, unusual, unusual_type, neg_type}."""
    rng = random.Random(seed)
    customers = ([_Customer(rng, "casual", i) for i in range(n_casual)] +
                 [_Customer(rng, "regular", i) for i in range(n_regular)] +
                 [_Customer(rng, "bulk", i) for i in range(n_bulk)])
    p_order = {"casual": 0.12, "regular": 0.65, "bulk": 0.6}
    orders, labels, cust_of, n = [], {}, {}, 0
    base = datetime(2026, 6, 23)

    def new_id():
        nonlocal n
        n += 1
        return f"S{n:04d}"

    def stamp(po):
        d = base + timedelta(days=14 * po + rng.randint(0, 4))
        return d.replace(hour=rng.choice(HOURS), minute=rng.randint(0, 59), second=rng.randint(0, 59))

    def add(c, items, when, **lab):
        o = Order(new_id(), c.name, c.phone, when, items)
        orders.append(o)
        labels[o.id] = {"duplicate": False, "dup_type": None, "unusual": False, "unusual_type": None, "neg_type": None, **lab}
        cust_of[o.id] = c
        return o

    # 1) pesanan normal (semua negatif)
    for po in range(n_po):
        for c in customers:
            if rng.random() < p_order[c.kind]:
                items = _bulk_items(rng, c) if c.kind == "bulk" else ({c.fav: c.qty} if c.kind == "regular" else _casual_items(rng))
                add(c, items, stamp(po), neg_type="repeat_next_po" if c.kind != "casual" else None)

    normal = [o for o in orders if cust_of[o.id].kind != "bulk"]
    rng.shuffle(normal)

    # 2) hard negative: orang berbeda, isi identik, berdekatan
    for o in normal[:10]:
        other = rng.choice([c for c in customers if c.phone != o.phone and c.kind != "bulk"])
        add(other, dict(o.items), o.created_at + timedelta(minutes=rng.randint(1, 20)), neg_type="same_items_diff_person")
    # 3) hard negative: nama mirip, nomor & isi berbeda (anggota keluarga/teman)
    for o in normal[10:16]:
        twin = _Customer(rng, "casual", 0)
        twin.name = o.name + " & Lia"
        add(twin, {"melon": 1}, o.created_at + timedelta(minutes=rng.randint(2, 25)), neg_type="similar_name_diff_phone")
    # 4) hard negative: pelanggan sama menambah pesanan berbeda (isi beda) dalam 30 menit
    for o in normal[16:24]:
        c = cust_of[o.id]
        extra = rng.choice([v for v in WEIGHTS if v not in o.items])
        add(c, {extra: 1}, o.created_at + timedelta(minutes=rng.randint(3, 25)), neg_type="same_customer_different_items")

    # 4b) kasus ambigu: pelanggan sama memesan isi persis sama lagi (mis. untuk teman). Sah, tapi mirip ganda.
    for o in normal[24:30]:
        add(cust_of[o.id], dict(o.items), o.created_at + timedelta(minutes=rng.randint(8, 25)), neg_type="legit_repeat_same_items")

    # 5) pesanan GANDA (positif)
    pool = [o for o in normal[30:] if labels[o.id]["neg_type"] is None or labels[o.id]["neg_type"] == "repeat_next_po"]
    types = ["exact"] * 8 + ["phone_format"] * 5 + ["name_typo"] * 6 + ["phone_typo"] * 4 + ["qty_edit"] * 6 + ["combo"] * 5 + ["diff_phone"] * 4
    for t, o in zip(types, rng.sample(pool, k=min(len(types), len(pool)))):
        c = cust_of[o.id]
        items, name, phone = dict(o.items), o.name, o.phone
        gap = rng.randint(0, 5) if t == "exact" else rng.randint(1, 27)
        if t == "phone_format":
            phone = "+62 " + o.phone[1:4] + "-" + o.phone[4:8] + "-" + o.phone[8:]
        elif t == "name_typo":
            i = rng.randrange(len(name))
            name = name[:i] + rng.choice("aiueo") + name[i + 1:] if name[i].isalpha() else name + "a"
        elif t == "phone_typo":
            i = rng.randrange(4, len(phone))
            phone = phone[:i] + str((int(phone[i]) + rng.randint(1, 9)) % 10) + phone[i + 1:]
        elif t in ("qty_edit", "combo"):
            k = rng.choice(list(items))
            items[k] = max(1, items[k] + rng.choice([-1, 1]))
            if t == "combo":  # salah ketik nama + jumlah diubah
                i = rng.randrange(len(name))
                name = name[:i] + rng.choice("aiueo") + name[i + 1:] if name[i].isalpha() else name + "a"
        elif t == "diff_phone":  # pelanggan memakai nomor lain, nama & isi sama
            phone = "0857" + "".join(str(rng.randrange(10)) for _ in range(8))
        dup = Order(new_id(), name, phone, o.created_at + timedelta(minutes=gap, seconds=rng.randint(0, 59)), items)
        orders.append(dup)
        labels[dup.id] = {"duplicate": True, "dup_type": t, "unusual": False, "unusual_type": None, "neg_type": None}
        cust_of[dup.id] = c

    # 6) jumlah TIDAK WAJAR (positif)
    pool2 = [o for o in normal if not labels[o.id]["duplicate"] and labels[o.id]["neg_type"] in (None, "repeat_next_po")][30:]
    regulars = [o for o in pool2 if cust_of[o.id].kind == "regular"]
    for o in rng.sample(regulars, k=min(6, len(regulars))):  # salah ketik nol: 2 -> 20 (dan seterusnya)
        c = cust_of[o.id]
        k = next(iter(o.items))
        bad = Order(new_id(), c.name, c.phone, o.created_at + timedelta(days=rng.randint(1, 3), hours=1), {k: o.items[k] * 15})
        orders.append(bad)
        labels[bad.id] = {"duplicate": False, "dup_type": None, "unusual": True, "unusual_type": "zero_typo", "neg_type": None}
        cust_of[bad.id] = c
    for _ in range(5):  # pelanggan baru langsung memesan sangat banyak
        c = _Customer(rng, "casual", 0)
        o = add(c, {rng.choice(list(WEIGHTS)): rng.randint(90, 260)}, stamp(rng.randrange(n_po)))
        labels[o.id].update(unusual=True, unusual_type="huge_new")
    for _ in range(3):  # isi kosong
        c = rng.choice(customers)
        o = add(c, {}, stamp(rng.randrange(n_po)))
        labels[o.id].update(unusual=True, unusual_type="empty")
    for c in rng.sample([c for c in customers if c.kind == "bulk"], k=min(2, n_bulk)):  # bulk langganan yang melonjak
        o = add(c, {v: q * 5 for v, q in _bulk_items(rng, c).items()}, stamp(rng.randrange(n_po)))
        labels[o.id].update(unusual=True, unusual_type="bulk_spike")

    # 7) hard negative: pelanggan kecil yang sah naik jadi bulk di PO berikutnya (bukan salah ketik)
    casual_with_orders = [c for c in customers if c.kind == "casual" and any(cust_of[o.id] is c for o in orders)]
    rng.shuffle(casual_with_orders)
    for c in casual_with_orders[:6]:  # bulk campur varian
        last = max(o.created_at for o in orders if cust_of[o.id] is c)
        add(c, _bulk_items(rng, c), last + timedelta(days=rng.randint(7, 20)), neg_type="casual_to_bulk_mixed")
    for c in casual_with_orders[6:10]:  # bulk satu rasa (sulit dibedakan dari salah ketik)
        last = max(o.created_at for o in orders if cust_of[o.id] is c)
        add(c, {c.fav: rng.randint(20, 30)}, last + timedelta(days=rng.randint(7, 20)), neg_type="casual_to_bulk_single")

    orders.sort(key=lambda o: o.created_at)
    return orders, labels
