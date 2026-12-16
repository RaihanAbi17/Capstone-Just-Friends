# Just Friends AI API (A26-CS235)

API (FastAPI) untuk capstone UMKM Just Friends. Menyediakan:

- **Rekomendasi paket bulk order**: komposisi varian dan jumlah botol sesuai jumlah tamu, jenis acara, budget, dan preferensi rasa, lengkap dengan penjelasan (LLM Gemini, dengan cadangan template).
- **Pendeteksi pesanan ganda atau tidak wajar**: menandai pesanan yang perlu ditinjau admin.

## Struktur folder

| File | Isi |
|---|---|
| `main.py` | Aplikasi FastAPI (endpoint, validasi, pembatas laju, pemanggil Gemini) |
| `bulk_recommender.py` | Logika rekomendasi paket berbasis aturan (tanpa model AI) |
| `penjelasan_paket.py` | Penjelasan paket: Gemini + validasi jawaban + template cadangan |
| `pendeteksi_pesanan.py` | Aturan deteksi pesanan ganda, mirip, dan jumlah tidak wajar |
| `test_api.py` | Uji otomatis API (13 uji) |
| `requirements.txt` | Dependensi Python |

Semua file harus berada di satu folder, karena `main.py` meng-import tiga modul lainnya.

## Model AI

Sistem ini **tidak memiliki model machine learning yang dilatih sendiri**, sehingga tidak ada file model (`.h5`, `.pkl`, dan sejenisnya). Komponen "AI" terbagi menjadi dua jenis:

| Komponen | Pendekatan | Model / file |
|---|---|---|
| Rekomendasi paket bulk order (`bulk_recommender.py`) | **Berbasis aturan** (rule-based): perhitungan jumlah botol, pembagian varian berbobot dengan penyesuaian preferensi rasa, dan penyesuaian budget. Tanpa pelatihan model dan tanpa dataset latih. | Tidak ada file model. Logika dan parameter ada di kode. |
| Penjelasan paket (`penjelasan_paket.py`) | **Large Language Model (LLM) pra-latih**: Google Gemini (`gemini-3.5-flash-lite`) lewat Gemini API. Tidak dilatih ulang atau di-fine-tune. | Tidak ada file model, diakses lewat API dengan `GEMINI_API_KEY`. |
| Pendeteksi pesanan ganda atau tidak wajar (`pendeteksi_pesanan.py`) | **Aturan dan statistik**: normalisasi nomor dan nama, kemiripan nama (jarak Levenshtein), jendela waktu, dan deteksi pencilan (IQR). | Tidak ada file model. Parameter ada di `KONFIG_DEFAULT`. |

Cara kerja rekomendasi paket secara ringkas:

1. Jumlah botol = jumlah tamu x botol per tamu (sesuai jenis acara) + cadangan 10%.
2. Varian dipilih dan dibagi menurut bobot dasar tiap varian, ditambah bobot jika rasanya cocok dengan preferensi pengguna (maksimal 4 varian, minimal 3 botol per varian).
3. Jumlah dan komposisi disesuaikan agar total harga tidak melebihi budget, lalu dicek terhadap minimum bulk order (20 botol).

Peran LLM dibatasi: Gemini **hanya menulis teks penjelasan** dari hasil hitungan di atas dan tidak menentukan komposisi, jumlah, atau harga. Jawaban LLM divalidasi oleh kode (angka dan nama varian harus sesuai hasil hitungan). Jika LLM gagal, tidak aktif, atau jawabannya ditolak, API memakai teks template.

**Berkas pendukung di Google Drive**

Karena tidak ada file model, berkas yang diunggah adalah arsip kode logika AI dan konfigurasinya (`bulk_recommender.py`, `penjelasan_paket.py`, `pendeteksi_pesanan.py`):

- Link folder Google Drive: `https://drive.google.com/drive/folders/18vqiatoPd0N8kjrswBX-0nAnXGghR6lY?usp=sharing`
- Akses: akun `capstone@student.devacademy.id` dapat melihat dan mengunduh berkas.

## Menjalankan di lokal

Butuh Python 3.11 atau lebih baru.

**Windows (PowerShell)**

```powershell
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

**Mac / Linux**

```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Buka `http://127.0.0.1:8000/docs` untuk dokumentasi interaktif (Swagger UI). Semua endpoint bisa dicoba dari sana.

Jika PowerShell menolak mengaktifkan venv ("running scripts is disabled"), jalankan sekali:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

Untuk server (bukan lokal), jalankan tanpa `--reload`:

```
uvicorn main:app --host 0.0.0.0 --port 8000
```

Jangan menambahkan `--workers`. Pembatas laju LLM disimpan di memori per proses, jadi dengan banyak worker batasnya menjadi tidak akurat.

## Variabel lingkungan

| Variabel | Wajib | Default | Keterangan |
|---|---|---|---|
| `GEMINI_API_KEY` | Tidak | kosong | Jika kosong, penjelasan memakai template. Isi untuk mengaktifkan penjelasan LLM. |
| `GEMINI_MODEL` | Tidak | `gemini-3.5-flash-lite` | Nama model Gemini yang tersedia di akun. |
| `LLM_TIMEOUT_DETIK` | Tidak | `8` | Batas waktu satu panggilan LLM. |
| `LLM_MAKS_PER_IP` | Tidak | `5` | Batas panggilan LLM per IP per menit. |
| `LLM_MAKS_GLOBAL` | Tidak | `12` | Batas panggilan LLM total per menit (melindungi kuota). |
| `INTERNAL_API_KEY` | **Ya, di produksi** | kosong | Kunci untuk endpoint internal (header `X-API-Key`). Jika kosong, endpoint internal terbuka tanpa kunci. |
| `CORS_ORIGINS` | Ya, untuk website | kosong | Alamat website yang boleh memanggil API, dipisah koma. |

Cara mengisi di PowerShell (berlaku hanya di terminal itu, isi lagi setiap membuka terminal baru):

```powershell
$env:GEMINI_API_KEY="isi-key-anda"
$env:INTERNAL_API_KEY="isi-kunci-rahasia-yang-panjang"
$env:CORS_ORIGINS="http://localhost:5173"
uvicorn main:app --reload
```

File `.env` **tidak dibaca otomatis** oleh kode ini. Di server atau hosting, isi variabel lewat pengaturan variabel lingkungan platformnya. **Jangan menuliskan key di kode atau meng-commit-nya ke GitHub.**

Cek konfigurasi lewat `GET /health`: `llm_dikonfigurasi` bernilai `true` jika `GEMINI_API_KEY` terisi.

## Endpoint

| Method | Path | Akses | Dipanggil oleh |
|---|---|---|---|
| GET | `/health` | publik | pemantauan |
| POST | `/rekomendasi-paket` | publik | website |
| POST | `/periksa-pesanan` | internal (`X-API-Key`) | backend, setelah pesanan tersimpan |
| POST | `/periksa-semua` | internal (`X-API-Key`) | halaman rekap admin |

### POST /rekomendasi-paket

Request:

```json
{
  "jumlah_tamu": 50,
  "jenis_acara": "syukuran",
  "budget": 700000,
  "preferensi": ["manis"],
  "dengan_penjelasan": true
}
```

| Field | Aturan |
|---|---|
| `jumlah_tamu` | bilangan bulat, lebih dari 0 |
| `jenis_acara` | `syukuran`, `bingkisan`, `arisan/keluarga`, `bakti sosial/komunitas`, `pernikahan`, atau `lainnya`. Nilai lain dianggap `lainnya` dan diberi catatan. |
| `budget` | angka lebih dari 0 (rupiah) |
| `preferensi` | opsional, tag rasa: `manis`, `segar`, `asam`, `creamy`, `ringan`, `tropical`, `kental`, `rich`, `chocolatey` |
| `dengan_penjelasan` | `true` untuk meminta teks penjelasan (default `false`) |

Response (ringkas):

```json
{
  "input": { "jumlah_tamu": 50, "jenis_acara": "syukuran", "budget": 700000, "preferensi": ["manis"] },
  "paket": [
    { "varian": "Mangga", "jumlah": 19, "harga_satuan": 11000, "subtotal": 209000 }
  ],
  "total_botol": 58,
  "total_harga": 690000,
  "sisa_budget": 10000,
  "dalam_budget": true,
  "min_bulk_order": 20,
  "memenuhi_min_bulk": true,
  "catatan": ["Jumlah botol disesuaikan menjadi 58 agar tidak melebihi budget."],
  "prefill_formulir": { "varian": "Mangga x19, Jambu x13, ...", "jumlah": 58, "peruntukan": "syukuran" },
  "penjelasan": { "teks": "...", "sumber": "llm", "alasan_fallback": null }
}
```

Input tidak valid (misalnya `jumlah_tamu: 0`) mengembalikan status **422**.

**Yang harus dicek frontend:**

- `dalam_budget`: jika `false`, budget belum cukup. Paket yang dikembalikan adalah paket minimum (1 botol per tamu dengan varian termurah) dan melebihi budget. Tampilkan peringatan dan isi `catatan`, jangan mengisi formulir otomatis tanpa pemberitahuan.
- `memenuhi_min_bulk`: jika `false`, jumlah botol di bawah minimum bulk order. `catatan` menjelaskan tambahan yang diperlukan.
- `prefill_formulir`: dipakai untuk mengisi formulir pesanan.

### Penjelasan (LLM dan cadangan)

Field `penjelasan` hanya ada jika `dengan_penjelasan` bernilai `true`. Isinya:

- `sumber`: `"llm"` jika teks dari Gemini, `"template"` jika memakai teks cadangan.
- `alasan_fallback`: `null` jika dari LLM. Jika template, berisi alasannya:
  - `LLM tidak diaktifkan`: `GEMINI_API_KEY` kosong.
  - `batas pemanggilan LLM tercapai`: pembatas laju aktif.
  - `error layanan LLM (...)`: Gemini gagal (kuota, key, model, atau batas waktu). Detail lengkap ada di log server (`LLM gagal: ...`).
  - Alasan validasi: jawaban LLM ditolak karena memuat angka atau varian yang tidak ada di hasil hitungan, terlalu panjang (lebih dari 700 karakter), atau memuat persen.

Penjelasan selalu tersedia. Jika LLM gagal, pemesanan tidak terpengaruh. Frontend cukup menampilkan `penjelasan.teks` apa pun sumbernya. Nama, nomor WhatsApp, dan isi pesanan tidak dikirim ke LLM dan tidak dicatat ke log.

Catatan teknis: batas waktu LLM dipasang di sisi aplikasi (bukan lewat `HttpOptions(timeout=...)` milik SDK), karena opsi SDK itu menambahkan header `X-Server-Timeout` yang dapat memicu error 400 `INVALID_ARGUMENT` dari Gemini API.

### POST /periksa-pesanan (internal)

Header: `X-API-Key: <INTERNAL_API_KEY>`

```json
{
  "pesanan": {
    "id": "A2", "nama": "Budi Santoso", "nomor_wa": "081234567890",
    "varian": "Mangga", "jumlah": 30, "peruntukan": "syukuran",
    "catatan": "", "waktu": "2026-12-10T10:05:00"
  },
  "pembanding": [
    {
      "id": "A1", "nama": "Budi Santoso", "nomor_wa": "081234567890",
      "varian": "Mangga", "jumlah": 30, "peruntukan": "syukuran",
      "catatan": "", "waktu": "2026-12-10T10:00:00"
    }
  ]
}
```

`pembanding` berisi pesanan lain yang sudah ada. Response:

```json
{
  "order_id": "A2",
  "perlu_ditinjau": true,
  "flag": ["duplikat"],
  "label": ["Kemungkinan pesanan ganda"],
  "alasan": ["Nomor, varian, dan jumlah sama dengan A1 (selisih 5 menit)."],
  "order_terkait": ["A1"]
}
```

Jenis `flag`: `duplikat` (Kemungkinan pesanan ganda), `mirip` (Mirip pesanan lain), `jumlah_tidak_wajar` (Jumlah tidak wajar). Pesanan yang ditandai ditinjau manual oleh admin, bukan ditolak otomatis.

### POST /periksa-semua (internal)

Header sama. Body: `{"pesanan": [ ... daftar pesanan ... ]}`. Response:

```json
{
  "hasil": [ { "order_id": "A1", "perlu_ditinjau": false, "flag": [], "label": [], "alasan": [], "order_terkait": [] } ],
  "jumlah_ditandai": 0
}
```

Pesanan dengan format `waktu` tidak valid tidak diperiksa dan diberi field `error`.

## Aturan dan asumsi yang perlu dikonfirmasi PIC UMKM

Nilai-nilai ini ada di kode dan ditandai sebagai asumsi tim:

- `NAIKKAN_KE_MIN_BULK = False` (di `bulk_recommender.py`): jika jumlah botol di bawah minimum bulk order (20), paket **tidak** otomatis dinaikkan, hanya diberi catatan. Ubah ke `True` jika paket harus otomatis dinaikkan ke minimum selama budget cukup.
- `maks_wajar_botol = 250` (di `pendeteksi_pesanan.py`): pesanan di atas jumlah ini ditandai tidak wajar.
- Botol per tamu: 1,2 untuk syukuran, bingkisan, arisan/keluarga, bakti sosial/komunitas, dan pernikahan; 1,0 untuk `lainnya`. Cadangan 10%, minimum bulk 20 botol.
- Menu dan harga ada di `MENU` (`bulk_recommender.py`). Perbarui jika daftar varian atau harga berubah.

## Menjalankan uji

Dengan venv aktif:

```
python test_api.py
```

Hasil yang diharapkan: "Semua 13 uji API lulus". Uji ini tidak memanggil Gemini.

## Catatan keamanan

- Jangan commit `GEMINI_API_KEY`, `INTERNAL_API_KEY`, atau file `.env`. Pastikan `.gitignore` memuat `venv/`, `__pycache__/`, dan `.env`.
- Di produksi, `INTERNAL_API_KEY` wajib diisi dan `CORS_ORIGINS` diisi dengan alamat website yang sebenarnya.
- Pembatas laju dan batas waktu LLM ada untuk melindungi kuota Gemini. Frontend sebaiknya meminta penjelasan hanya saat pengguna menekan tombol hasil, bukan pada setiap perubahan isian.
