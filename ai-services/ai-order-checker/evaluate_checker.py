"""Evaluasi pendeteksi pesanan ganda & tidak wajar pada data sintetis berlabel.

Jalankan:  python evaluate_checker.py
Mengukur: precision, recall, F1 (tingkat pesanan), recall per jenis anomali, false positive per jenis kasus sulit,
perbandingan dengan baseline (aturan persis yang dipakai website), tuning ambang, dan rata-rata beberapa seed.
"""
from __future__ import annotations

import math
from collections import Counter
from statistics import mean, pstdev

from order_checker import (DUP_THRESHOLD, DUP_WINDOW_MIN, UNUSUAL_NEW_CUSTOMER, detect_duplicates, detect_unusual,
                           items_similarity, normalize_phone, minutes_between)
from synth_orders import generate

SEEDS = [1, 2, 3, 4, 5]


def prf(pred: set, truth: set) -> tuple[float, float, float]:
    tp = len(pred & truth)
    p = tp / len(pred) if pred else 0.0
    r = tp / len(truth) if truth else 0.0
    f = 2 * p * r / (p + r) if p + r else 0.0
    return p, r, f


def baseline_exact(orders, window=DUP_WINDOW_MIN) -> set:
    """Aturan sederhana di website: nomor sama + isi persis sama + selisih waktu <= jendela."""
    ordered = sorted(orders, key=lambda o: o.created_at)
    out = set()
    for j, cur in enumerate(ordered):
        for prev in ordered[:j]:
            if (normalize_phone(prev.phone) == normalize_phone(cur.phone) and prev.items == cur.items
                    and minutes_between(prev.created_at, cur.created_at) <= window):
                out.add(cur.id)
                break
    return out


def baseline_global_threshold(orders, limit=UNUSUAL_NEW_CUSTOMER) -> set:
    return {o.id for o in orders if o.bottles > limit or o.bottles <= 0}


def history_ratios(orders) -> dict:
    """Rasio jumlah botol terhadap median riwayat pelanggan (1.0 jika belum ada riwayat)."""
    from statistics import median
    from order_checker import normalize_phone
    prior, out = {}, {}
    for o in sorted(orders, key=lambda o: o.created_at):
        k = normalize_phone(o.phone)
        out[o.id] = (o.bottles / median(prior[k])) if prior.get(k) and median(prior[k]) > 0 else 1.0
        if o.bottles > 0:
            prior.setdefault(k, []).append(o.bottles)
    return out


def isolation_forest(orders, contamination=0.04, with_history=True):
    try:
        import numpy as np
        from sklearn.ensemble import IsolationForest
    except ImportError:
        return None
    hr = history_ratios(orders)
    X = np.array([[math.log1p(o.bottles), len(o.items)] + ([math.log1p(hr[o.id])] if with_history else []) for o in orders])
    model = IsolationForest(n_estimators=200, contamination=contamination, random_state=0).fit(X)
    return {o.id for o, y in zip(orders, model.predict(X)) if y == -1}


def evaluate_seed(seed: int, threshold: float = DUP_THRESHOLD):
    orders, labels = generate(seed)
    truth_dup = {i for i, l in labels.items() if l["duplicate"]}
    truth_unu = {i for i, l in labels.items() if l["unusual"]}
    flags_d = {f.order_id for f in detect_duplicates(orders, threshold=threshold)}
    flags_u = {f.order_id for f in detect_unusual(orders)}
    return orders, labels, truth_dup, truth_unu, flags_d, flags_u


def main():
    print("=== PESANAN GANDA (rata-rata 5 seed, ambang %.2f) ===" % DUP_THRESHOLD)
    rows = {"Aturan persis (baseline website)": [], "Skor kemiripan (usulan)": []}
    for s in SEEDS:
        orders, labels, td, tu, fd, fu = evaluate_seed(s)
        rows["Aturan persis (baseline website)"].append(prf(baseline_exact(orders), td))
        rows["Skor kemiripan (usulan)"].append(prf(fd, td))
    print(f"{'Metode':<36}{'Precision':>12}{'Recall':>10}{'F1':>8}")
    for name, vals in rows.items():
        p, r, f = (mean(v[i] for v in vals) for i in range(3))
        sd = pstdev([v[2] for v in vals])
        print(f"{name:<36}{p:>12.3f}{r:>10.3f}{f:>8.3f}  (sd F1 {sd:.3f})")

    print("\nRecall per jenis ganda (gabungan semua seed):")
    hit, tot = Counter(), Counter()
    base_hit = Counter()
    for s in SEEDS:
        orders, labels, td, tu, fd, fu = evaluate_seed(s)
        be = baseline_exact(orders)
        for i in td:
            t = labels[i]["dup_type"]
            tot[t] += 1
            hit[t] += i in fd
            base_hit[t] += i in be
    print(f"{'Jenis':<16}{'Usulan':>10}{'Baseline':>10}{'n':>6}")
    for t in sorted(tot):
        print(f"{t:<16}{hit[t] / tot[t]:>10.2f}{base_hit[t] / tot[t]:>10.2f}{tot[t]:>6}")

    print("\nFalse positive per jenis kasus sulit (usulan):")
    fp, negs = Counter(), Counter()
    for s in SEEDS:
        orders, labels, td, tu, fd, fu = evaluate_seed(s)
        for i, l in labels.items():
            if not l["duplicate"]:
                negs[l["neg_type"] or "normal_lainnya"] += 1
                if i in fd:
                    fp[l["neg_type"] or "normal_lainnya"] += 1
    for k in sorted(negs):
        print(f"  {k:<32}{fp[k]:>4} dari {negs[k]:>4} salah ditandai")

    print("\nTuning ambang skor (rata-rata 5 seed):")
    print(f"{'Ambang':<8}{'Precision':>11}{'Recall':>9}{'F1':>8}")
    for th in [0.55, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95]:
        vals = []
        for s in SEEDS:
            orders, labels, td, tu, fd, fu = evaluate_seed(s, th)
            vals.append(prf(fd, td))
        p, r, f = (mean(v[i] for v in vals) for i in range(3))
        print(f"{th:<8.2f}{p:>11.3f}{r:>9.3f}{f:>8.3f}")

    print("\n=== JUMLAH TIDAK WAJAR (rata-rata 5 seed) ===")
    res = {"Batas global > 60 botol (baseline)": [], "Aturan + riwayat pelanggan (usulan)": [], "Isolation Forest + rasio riwayat (eksperimen)": []}
    skipped_if = False
    per_type, per_hit = Counter(), Counter()
    for s in SEEDS:
        orders, labels, td, tu, fd, fu = evaluate_seed(s)
        res["Batas global > 60 botol (baseline)"].append(prf(baseline_global_threshold(orders), tu))
        res["Aturan + riwayat pelanggan (usulan)"].append(prf(fu, tu))
        iso = isolation_forest(orders)
        if iso is None:
            skipped_if = True
        else:
            res["Isolation Forest + rasio riwayat (eksperimen)"].append(prf(iso, tu))
        for i in tu:
            per_type[labels[i]["unusual_type"]] += 1
            per_hit[labels[i]["unusual_type"]] += i in fu
    print(f"{'Metode':<46}{'Precision':>11}{'Recall':>9}{'F1':>8}")
    for name, vals in res.items():
        if not vals:
            print(f"{name:<46}  (lewati: scikit-learn belum terpasang)")
            continue
        p, r, f = (mean(v[i] for v in vals) for i in range(3))
        print(f"{name:<46}{p:>11.3f}{r:>9.3f}{f:>8.3f}")
    print("\nRecall per jenis tidak wajar (usulan):")
    for t in sorted(per_type):
        print(f"  {t:<14}{per_hit[t] / per_type[t]:>6.2f}  (n={per_type[t]})")
    fpu = Counter()
    for s in SEEDS:
        orders, labels, td, tu, fd, fu = evaluate_seed(s)
        for i in fu - tu:
            fpu[labels[i]["neg_type"] or "normal_lainnya"] += 1
    print("False positive 'tidak wajar' (usulan):", dict(fpu) or "tidak ada")
    print("\nCatatan: hasil pada data sintetis, bukan jaminan akurasi di data nyata. Validasi akhir butuh sampel pesanan nyata (anonim) yang dilabeli manual.")


if __name__ == "__main__":
    main()
