# AI: Pendeteksi Pesanan Ganda dan Jumlah Tidak Wajar (Just Friends)

Memeriksa daftar pesanan dan **memberi penanda** pada pesanan yang kemungkinan ganda atau jumlahnya janggal.
Dikerjakan oleh Muhajir Alhamdi (AI Engineer, tim A26-CS235).

**Aturan penting:** hanya penanda untuk ditinjau tim. **Tidak ada pesanan yang dihapus atau dibatalkan otomatis.**
Berjalan lokal tanpa layanan AI, sehingga nama dan nomor pelanggan tidak dikirim ke pihak lain.

## Cara kerja
**Pesanan ganda.** Tiap pesanan dibandingkan dengan pesanan lain dalam jendela **30 menit** (di luar itu skor 0, jadi pelanggan
langganan yang memesan lagi di PO berikutnya tidak salah ditandai).

`skor = (0,40 x nomor + 0,20 x nama + 0,40 x isi pesanan) x (1 - 0,15 x selang_menit / 30)`

Skor >= **0,70** ditandai (pesanan yang lebih baru), lengkap dengan alasan. Nomor dinormalkan (`08..` sama dengan `+62..`),
nama toleran salah ketik dan tanpa kata sapaan (Kak/Bang/dst).

**Jumlah tidak wajar.** Isi kosong atau > 200 botol; pelanggan baru > 60 botol; pelanggan lama yang jumlahnya >= 4x kebiasaannya
(minimal 10 botol, dan hanya satu varian atau > 60 botol). Pelanggan bulk langganan dengan jumlah biasa tidak ditandai.

## Isi folder
| File | Fungsi |
|---|---|
| `order_checker.py` | Detektor + pembaca CSV ekspor rekap website |
| `api.py` | FastAPI: `POST /api/check-orders`, `GET /health` |
| `check_orders.py` | Periksa file CSV: `python check_orders.py rekap-contoh.csv` |
| `coba_ganda.py` | 10 skenario dengan hasil yang diharapkan |
| `synth_orders.py` | Generator data sintetis berlabel |
| `evaluate_checker.py` | Evaluasi: baseline vs usulan, tuning ambang |
| `test_order_checker.py`, `test_api.py` | Tes otomatis |
| `variants.json` | Daftar varian (untuk mengenali nama jus di CSV) |
| `rekap-contoh.csv`, `evaluation_output.txt` | Contoh data dan keluaran evaluasi |

## Menjalankan
```bash
cd ai-order-checker
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1      Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q                         # harus lulus semua
python coba_ganda.py                        # 10 skenario, hasil: 10 dari 10 sesuai harapan
python check_orders.py rekap-contoh.csv     # periksa CSV
python -m uvicorn api:app --reload --port 8001   # API, dokumentasi di /docs
pip install -r requirements-extra.txt && python evaluate_checker.py   # evaluasi (opsional)
```

## Endpoint
`POST /api/check-orders`
```json
[
  {"id":"P1","name":"Nadia Putri","phone":"081200000001","created_at":"2026-11-06T10:00:00","items":{"alpukat":2,"melon":1}},
  {"id":"P2","name":"Nadya Putri","phone":"+62 812-0000-0001","created_at":"2026-11-06T10:04:00","items":{"alpukat":2,"melon":1}}
]
```
Respons: `ganda` dan `tidak_wajar`, masing-masing berisi `order_id`, `jenis`, `skor`, `tingkat` (tinggi/sedang), `alasan`, `terkait`.
Atur alamat website yang boleh memanggil lewat `JF_CORS_ORIGINS`.

## Hasil evaluasi (data sintetis berlabel, rata-rata 5 seed)
| Pesanan ganda | Precision | Recall | F1 |
|---|---|---|---|
| Baseline (aturan persis) | 0,78 | 0,57 | 0,66 |
| Skor kemiripan (usulan) | 0,85 | 0,87 | 0,86 |

Jumlah tidak wajar: aturan + riwayat pelanggan F1 sekitar 0,89 (batas global > 60 botol sekitar 0,77).

## Keterbatasan
- Semua angka dari **data sintetis**, bukan data nyata. Validasi di data nyata adalah pengembangan lanjutan.
- Nomor ganti total tidak tertangkap. Pelanggan yang sah memesan isi sama lagi untuk temannya ikut ditandai (karena itu bunyinya "perlu dicek").
- Ambang (0,70), jendela (30 menit), dan batas jumlah adalah asumsi tim dan dapat diatur di `order_checker.py`.
- Prototype untuk demonstrasi dan validasi, belum untuk operasional produksi.
