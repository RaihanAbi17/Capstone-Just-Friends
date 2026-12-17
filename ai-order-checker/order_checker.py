"""Pendeteksi pesanan ganda dan jumlah tidak wajar untuk rekap pesanan Just Friends.

Prinsip (sesuai Project Plan):
- Hanya PENANDA untuk ditinjau tim. Tidak ada pesanan yang dihapus atau dibatalkan otomatis.
- Berjalan lokal: nama dan nomor pelanggan TIDAK dikirim ke layanan AI mana pun.
- Setiap penanda disertai alasan yang bisa dibaca manusia dan skor yang bisa ditelusuri.
"""
from __future__ import annotations

import csv
import json
import re
from dataclasses import dataclass, field
from datetime import datetime
from difflib import SequenceMatcher
from pathlib import Path
from statistics import median
from typing import Optional

BULK_MIN = 20            # minimal bulk order (dari UMKM)
DUP_WINDOW_MIN = 30      # jendela waktu pesanan mirip (ASUMSI tim)
DUP_THRESHOLD = 0.70     # ambang skor pesanan ganda (hasil tuning di data sintetis, lihat evaluate_checker.py)
UNUSUAL_NEW_CUSTOMER = 60  # jumlah besar tanpa riwayat (ASUMSI tim, sama dengan website)
HARD_MAX = 200           # batas keras jumlah botol per pesanan
HISTORY_RATIO = 4.0      # >= 4x kebiasaan pelanggan dianggap janggal
HISTORY_MIN_BOTTLES = 10  # lonjakan di bawah ini tidak ditandai

W_PHONE, W_NAME, W_ITEMS = 0.40, 0.20, 0.40
TIME_PENALTY = 0.15      # skor turun hingga 15% di ujung jendela waktu

HONORIFICS = {"kak", "kk", "ka", "bang", "bg", "bu", "ibu", "mas", "mba", "mbak", "om", "tante",
              "pak", "pakde", "bunda", "bapak", "dek", "cik", "ci"}
CATALOG_PATH = Path(__file__).parent / "variants.json"


@dataclass
class Order:
    id: str
    name: str
    phone: str
    created_at: datetime
    items: dict  # id varian -> jumlah botol

    @property
    def bottles(self) -> int:
        return sum(int(q) for q in self.items.values())


@dataclass
class Flag:
    order_id: str
    kind: str                     # "duplicate" | "unusual"
    score: float                  # 0..1
    reasons: list = field(default_factory=list)
    related_id: Optional[str] = None

    @property
    def severity(self) -> str:
        return "tinggi" if self.score >= 0.9 else "sedang"


# ---------- normalisasi & kemiripan ----------
def normalize_phone(raw: str) -> str:
    p = re.sub(r"\D", "", str(raw or ""))
    if p.startswith("0"):
        p = "62" + p[1:]
    elif p.startswith("8"):
        p = "62" + p
    return p


def normalize_name(raw: str) -> str:
    tokens = re.sub(r"[^a-z\s]", " ", str(raw or "").lower()).split()
    return " ".join(t for t in tokens if t not in HONORIFICS)


def name_similarity(a: str, b: str) -> float:
    na, nb = normalize_name(a), normalize_name(b)
    if not na or not nb:
        return 0.0
    ratio = SequenceMatcher(None, na, nb).ratio()
    ta, tb = set(na.split()), set(nb.split())
    if ta <= tb or tb <= ta:       # "hanny" vs "hanny lia"
        ratio = max(ratio, 0.9)
    return ratio


def phone_similarity(a: str, b: str) -> float:
    pa, pb = normalize_phone(a), normalize_phone(b)
    if not pa or not pb:
        return 0.0
    if pa == pb:
        return 1.0
    if len(pa) == len(pb) and sum(x != y for x, y in zip(pa, pb)) <= 1:
        return 0.7                  # salah ketik satu digit
    return 0.0


def items_similarity(a: dict, b: dict) -> float:
    keys = set(a) | set(b)
    num = sum(min(a.get(k, 0), b.get(k, 0)) for k in keys)
    den = sum(max(a.get(k, 0), b.get(k, 0)) for k in keys)
    return num / den if den else 0.0


def minutes_between(a: datetime, b: datetime) -> float:
    return abs((a - b).total_seconds()) / 60.0


def pair_score(a: Order, b: Order, window: float = DUP_WINDOW_MIN) -> tuple[float, dict]:
    """Skor kemiripan dua pesanan. Waktu berfungsi sebagai gerbang: di luar jendela, skor 0."""
    dt = minutes_between(a.created_at, b.created_at)
    parts = {"phone": phone_similarity(a.phone, b.phone), "name": name_similarity(a.name, b.name),
             "items": items_similarity(a.items, b.items), "menit": dt}
    if dt > window:
        return 0.0, parts
    base = W_PHONE * parts["phone"] + W_NAME * parts["name"] + W_ITEMS * parts["items"]
    return base * (1 - TIME_PENALTY * dt / window), parts


def _dup_reasons(parts: dict) -> list:
    r = []
    if parts["phone"] == 1.0:
        r.append("nomor WhatsApp sama")
    elif parts["phone"] > 0:
        r.append("nomor WhatsApp hampir sama (beda 1 digit)")
    if parts["name"] >= 0.85:
        r.append("nama sama atau sangat mirip")
    if parts["items"] == 1.0:
        r.append("isi pesanan identik")
    elif parts["items"] >= 0.5:
        r.append(f"isi pesanan mirip ({parts['items']:.0%})")
    r.append(f"dikirim berselang {parts['menit']:.0f} menit")
    return r


# ---------- deteksi ----------
def detect_duplicates(orders: list, window: float = DUP_WINDOW_MIN, threshold: float = DUP_THRESHOLD) -> list:
    """Tandai pesanan yang kemungkinan ganda. Yang ditandai adalah pesanan YANG LEBIH BARU."""
    ordered = sorted(orders, key=lambda o: o.created_at)
    flags, start = [], 0
    for j, cur in enumerate(ordered):
        while start < j and minutes_between(ordered[start].created_at, cur.created_at) > window:
            start += 1
        best, best_parts, best_score = None, None, 0.0
        for prev in ordered[start:j]:
            s, parts = pair_score(prev, cur, window)
            if s > best_score:
                best, best_parts, best_score = prev, parts, s
        if best is not None and best_score >= threshold:
            flags.append(Flag(cur.id, "duplicate", round(best_score, 3), _dup_reasons(best_parts), best.id))
    return flags


def _customer_key(o: Order) -> str:
    return normalize_phone(o.phone) or normalize_name(o.name)


def detect_unusual(orders: list) -> list:
    """Tandai jumlah/isi yang janggal. Pelanggan bulk langganan dengan jumlah biasa TIDAK ditandai."""
    ordered = sorted(orders, key=lambda o: o.created_at)
    history: dict = {}
    flags = []
    for o in ordered:
        key = _customer_key(o)
        prior = history.setdefault(key, [])
        b = o.bottles
        reasons, score = [], 0.0
        if not o.items or b <= 0 or any(int(q) <= 0 for q in o.items.values()):
            reasons.append("isi pesanan kosong atau jumlah tidak valid")
            score = 1.0
        elif b > HARD_MAX:
            reasons.append(f"melebihi batas wajar {HARD_MAX} botol ({b} botol)")
            score = 1.0
        else:
            if prior:
                typical = median(prior)
                # Pesanan bulk asli di laporan PO berisi 4-5 varian campur. Lonjakan besar yang hanya satu varian
                # dari pelanggan yang biasa memesan sedikit lebih mungkin salah ketik (mis. 2 -> 20).
                concentrated = len(o.items) == 1
                if (typical > 0 and b >= HISTORY_MIN_BOTTLES and b >= HISTORY_RATIO * typical
                        and (concentrated or b > UNUSUAL_NEW_CUSTOMER)):
                    extra = " dan hanya satu varian" if concentrated else ""
                    reasons.append(f"{b / typical:.1f}x lipat dari kebiasaan pelanggan (median {typical:g} botol){extra}")
                    score = min(1.0, 0.6 + 0.1 * (b / typical) / HISTORY_RATIO)
            elif b > UNUSUAL_NEW_CUSTOMER:
                reasons.append(f"jumlah besar ({b} botol) dan belum ada riwayat pelanggan")
                score = min(1.0, 0.5 + b / (2 * HARD_MAX))
        if reasons:
            flags.append(Flag(o.id, "unusual", round(score, 3), reasons))
        if b > 0:
            prior.append(b)
    return flags


def analyze(orders: list, **kw) -> dict:
    dups = detect_duplicates(orders, **{k: v for k, v in kw.items() if k in ("window", "threshold")})
    unusual = detect_unusual(orders)
    return {
        "total_pesanan": len(orders),
        "ganda": [flag_to_dict(f) for f in dups],
        "tidak_wajar": [flag_to_dict(f) for f in unusual],
        "catatan": "Hanya penanda untuk ditinjau tim. Tidak ada pesanan yang dihapus otomatis.",
    }


def flag_to_dict(f: Flag) -> dict:
    return {"order_id": f.order_id, "jenis": f.kind, "skor": f.score, "tingkat": f.severity,
            "alasan": f.reasons, "terkait": f.related_id}


# ---------- impor dari ekspor CSV website ----------
def load_name_map(path: Path = CATALOG_PATH) -> dict:
    with open(path, encoding="utf-8") as f:
        return {v["nama"].lower(): v["id"] for v in json.load(f)["variants"]}


def parse_items_text(text: str, name_map: Optional[dict] = None) -> dict:
    name_map = name_map or load_name_map()
    items: dict = {}
    for part in str(text or "").split(","):
        m = re.match(r"\s*(\d+)\s*x\s*(.+?)\s*$", part, flags=re.I)
        if not m:
            continue
        qty, nm = int(m.group(1)), m.group(2).strip().lower()
        vid = name_map.get(nm) or re.sub(r"\W+", "_", nm)
        items[vid] = items.get(vid, 0) + qty
    return items


def orders_from_csv(path: str) -> list:
    """Baca ekspor 'Rekap pesanan' dari website (kolom: ID, Dibuat, Nama, WhatsApp, Pesanan)."""
    name_map = load_name_map()
    out = []
    with open(path, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            out.append(Order(row["ID"], row["Nama"], row["WhatsApp"],
                             datetime.fromisoformat(row["Dibuat"].replace("Z", "+00:00")).replace(tzinfo=None),
                             parse_items_text(row["Pesanan"], name_map)))
    return out
