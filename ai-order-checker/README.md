# AI: Pendeteksi Pesanan Ganda dan Jumlah Tidak Wajar (Just Friends)

Memeriksa daftar pesanan dan **memberi penanda** pada pesanan yang kemungkinan ganda atau jumlahnya janggal.
Dikerjakan oleh Muhajir Alhamdi (AI Engineer, tim A26-CS235).

**Aturan penting:** hanya penanda untuk ditinjau tim. **Tidak ada pesanan yang dihapus atau dibatalkan otomatis.**
Berjalan lokal tanpa layanan AI, sehingga nama dan nomor pelanggan tidak dikirim ke pihak lain.

## Masalah yang diselesaikan

**Latar belakang.** Just Friends adalah usaha jus buah 100% asli yang menerima *pre-order* dan *bulk order* lewat WhatsApp dan media
sosial. Menurut wawancara dengan PIC UMKM (Sandy Abdillah, 16 Oktober 2026), detail pesanan direkap manual oleh tim lalu dimasukkan
bertahap ke dashboard internal.

**Masalah yang dialami UMKM (hasil wawancara):**
- Pernah terjadi pesanan **terhitung ganda** dan data pesanan **tidak cocok** dengan pembayaran.
- Masalah ini cukup sering muncul, terutama saat jumlah pre-order melewati target.
- Setiap kejadian membutuhkan sekitar **1-2 jam** untuk mencocokkan ulang data pesanan dan pembayaran.

**Masalah teknis yang ditangani modul ini.** Pesanan yang sama bisa tercatat lebih dari sekali (misalnya formulir terkirim ulang atau
disalin dua kali), dan penulisannya tidak selalu identik (format nomor berbeda, nama salah ketik, jumlah diubah sedikit), sehingga sulit
terlihat saat rekap manual. Jumlah yang janggal (misalnya salah ketik 2 menjadi 20 botol) juga dapat luput saat rekap manual (contoh ini adalah asumsi tim, bukan temuan wawancara).

**Tujuan.** Memberi **penanda otomatis** pada pesanan yang berpotensi ganda atau jumlahnya janggal, lengkap dengan alasan, agar tim admin
bisa meninjaunya lebih cepat. Keputusan akhir tetap di tangan tim.

**Pengguna.** Tim admin Just Friends yang meninjau halaman rekap pesanan.

**Status integrasi.** Modul ini berdiri sendiri dan diakses lewat endpoint `POST /api/check-orders` atau CLI `check_orders.py`.
Penampilan penanda pada halaman rekap admin bergantung pada integrasi backend oleh tim Full-stack dan bukan bagian dari folder ini.

**Di luar cakupan (sesuai Project Plan):** tidak memvalidasi atau melacak pembayaran, tidak menghapus atau membatalkan pesanan otomatis,
tidak terhubung ke dashboard/spreadsheet internal yang sudah ada, tidak memakai data pelanggan asli, dan tidak mengirim nama atau nomor
pelanggan ke layanan AI.

**Catatan jujur.** Pengurangan waktu pengecekan ulang adalah harapan dan belum diukur. Yang sudah diuji hanya kemampuan modul pada data
sintetis (lihat Hasil evaluasi).

## Cara kerja
**Pesanan ganda.** Tiap pesanan dibandingkan dengan pesanan lain dalam jendela **30 menit** (di luar itu skor 0, jadi pelanggan
langganan yang memesan lagi di PO berikutnya tidak salah ditandai).

`skor = (0,40 x nomor + 0,20 x nama + 0,40 x isi pesanan) x (1 - 0,15 x selang_menit / 30)`

Skor >= **0,70** ditandai (pesanan yang lebih baru), lengkap dengan alasan. Nomor dinormalkan (`08..` sama dengan `+62..`),
nama toleran salah ketik dan tanpa kata sapaan (Kak/Bang/dst).

**Jumlah tidak wajar.** Isi kosong atau > 200 botol; pelanggan baru > 60 botol; pelanggan lama yang jumlahnya >= 4x kebiasaannya
(minimal 10 botol, dan hanya satu varian atau > 60 botol). Pelanggan bulk langganan dengan jumlah biasa tidak ditandai.

## Preprocessing
Sebelum dibandingkan, data pesanan dinormalkan: nomor telepon diseragamkan (`08..` sama dengan `+62..`, spasi dan tanda hubung dibuang),
nama diubah ke huruf kecil tanpa kata sapaan (Kak/Bang/dst) dan dibandingkan dengan toleransi salah ketik, isi pesanan dibandingkan
per varian dan jumlah, dan waktu dibaca dari `created_at`. Baris CSV dengan nama jus dikenali memakai `variants.json`.

## Jenis kasus yang diuji
| Jenis | Contoh | Diharapkan |
|---|---|---|
| Persis sama | Pesanan yang sama terkirim dua kali dalam beberapa menit | Ditandai ganda |
| Format nomor berbeda | `0812...` dan `+62 812...` | Ditandai ganda |
| Nama salah ketik | "Nadia" dan "Nadya" | Ditandai ganda |
| Nomor salah satu digit | Satu digit nomor berbeda | Ditandai ganda |
| Jumlah diubah sedikit | 2 botol menjadi 3 botol | Ditandai ganda |
| Nama salah ketik dan jumlah diubah | Gabungan dua jenis di atas | Ditandai ganda |
| Nomor ganti total | Nama dan isi sama, nomor lain | Tidak tertangkap (keterbatasan) |
| Pelanggan langganan memesan di PO berikutnya | Isi sama, selang 14 hari | **Tidak** ditandai |
| Dua orang berbeda, isi sama | Nomor dan nama berbeda | **Tidak** ditandai |
| Jumlah tidak wajar | 90 botol dari pelanggan baru; lonjakan 2 menjadi 30 botol | Ditandai tidak wajar |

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

## Hasil evaluasi (data sintetis berlabel, rata-rata 5 percobaan acak)
Beberapa konfigurasi dibandingkan pada data yang sama (sekitar 270 pesanan per percobaan): dua untuk pesanan ganda, dan tiga
(dua aturan dan satu model Isolation Forest sebagai pembanding) untuk jumlah tidak wajar. Tidak ada proses training pada konfigurasi yang dipakai.

| Pesanan ganda | Precision | Recall | F1 |
|---|---|---|---|
| Baseline (aturan persis: nomor sama, isi persis sama, dalam 30 menit) | 0,78 | 0,57 | 0,66 |
| Skor kemiripan berbobot (usulan, ambang 0,70) | 0,85 | 0,87 | 0,86 |

| Jumlah tidak wajar | Precision | Recall | F1 |
|---|---|---|---|
| Batas global > 60 botol (baseline) | 1,00 | 0,63 | 0,77 |
| Aturan + riwayat pelanggan (usulan) | 0,80 | 1,00 | 0,89 |
| Isolation Forest + rasio riwayat (pembanding) | 0,56 | 0,39 | 0,46 |

Tuning ambang (0,55 sampai 0,95): F1 tertinggi di 0,65 (0,872) dan 0,70 (0,860). Jumlah penanda salah sama pada keduanya (30 dari
lima percobaan). Ambang 0,70 dipilih karena F1-nya hampir sama dan selisihnya kecil pada data sintetis. Rincian lengkap ada di
`evaluation_output.txt`.

## Sumber data, API, dan library
| Jenis | Isi |
|---|---|
| Data | Data pesanan **sintetis berlabel** buatan tim (`synth_orders.py`), contoh rekap `rekap-contoh.csv` (dummy), dan `variants.json` (daftar nama varian dari PIC UMKM, untuk mengenali nama jus di CSV) |
| Data yang tidak dipakai | Data pelanggan asli (nama/nomor). Tidak ada di repositori |
| API/layanan AI | **Tidak ada.** Modul berjalan lokal, jadi data pelanggan tidak dikirim ke pihak lain |
| Library | Python standar (`difflib`, `statistics`, `csv`), FastAPI, Uvicorn, Pydantic, pytest, httpx; scikit-learn (opsional, hanya untuk pembanding Isolation Forest) |

## Keterbatasan
- Semua angka dari **data sintetis**, bukan data nyata. Validasi di data nyata adalah pengembangan lanjutan.
- Nomor ganti total tidak tertangkap. Pelanggan yang sah memesan isi sama lagi untuk temannya ikut ditandai (karena itu bunyinya "perlu dicek").
- Ambang (0,70), jendela (30 menit), dan batas jumlah adalah asumsi tim dan dapat diatur di `order_checker.py`.
- Prototype untuk demonstrasi dan validasi, belum untuk operasional produksi.
