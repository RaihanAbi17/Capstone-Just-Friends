# AI: Rekomendasi Varian Just Friends

Komponen AI untuk website pre-order Just Friends. Menyarankan varian jus berdasarkan jumlah orang, jenis acara,
dan preferensi rasa pelanggan. Dikerjakan oleh Muhajir Alhamdi (AI Engineer, tim A26-CS235).

## Masalah yang diselesaikan

**Latar belakang.** Just Friends menjual jus 100% buah asli dengan tujuh varian: mangga, alpukat, jambu, buah naga, melon, serta
Pinky Mango dan Avocado Choco Melt (dua terakhir khusus *pre-order*). Pelanggan terdiri dari pembeli per botol dan pembeli *bulk*
(minimal 20 botol, rasa boleh dicampur). Dari wawancara, UMKM menginginkan website resmi yang membantu pelanggan melihat informasi
produk dan mengirim pesanan secara lebih terstruktur.

**Masalah yang ditangani komponen ini.** Pelanggan harus memilih sendiri dari beberapa varian dengan karakter rasa yang berbeda (manis,
creamy, sedikit asam, segar, bercoklat, dan seterusnya), dan kebutuhan ini lebih terasa pada pemesan acara yang tidak mengenal semua
rasa. Selain itu, pelanggan menyatakan selera dengan bahasa sehari-hari, termasuk negasi ("yang nggak kemanisan, seger"), yang sulit
ditangkap oleh pencarian kata kunci biasa.

**Tujuan.** Menyarankan varian yang sesuai dengan jumlah orang, jenis acara, dan preferensi rasa pelanggan, lengkap dengan alasan dan
harga, sehingga pelanggan dapat memilih dan mengisi formulir pemesanan lebih cepat. Untuk pesanan *bulk*, memberi saran porsi
campuran rasa.

**Tantangan desain (dari Project Plan).**
- Saran hanya boleh memuat **varian dan harga yang dikonfirmasi PIC** (AI tidak boleh mengarang).
- Alur pemesanan utama **tidak boleh bergantung pada AI**; bila layanan AI gagal, saran tetap tersedia lewat aturan.
- **Nama dan nomor pelanggan tidak dikirim** ke layanan AI.

**Pengguna.** Calon pelanggan di website pre-order Just Friends.

**Di luar cakupan:** tidak menentukan atau mengubah harga, bukan *chatbot*, dan tidak menghitung jumlah botol sesuai *budget* (itu
tugas fitur perencana paket *bulk*).

**Catatan jujur.** Komponen ini adalah **usulan tim** di Project Plan, bukan keluhan yang disampaikan UMKM saat wawancara. Manfaatnya
(memilih varian lebih cepat) adalah harapan dan belum diukur pada pelanggan nyata.

## Cara kerja singkat
1. Teks preferensi ("manis tapi nggak kemanisan, seger") diubah menjadi **tag rasa** (manis, segar, creamy, dst).
   Aturan kata kunci selalu berjalan. **Gemini (opsional)** membantu memahami kalimat yang lebih bebas.
2. Setiap varian diberi skor: kecocokan tag, penalti untuk rasa yang dihindari, dan porsi penjualan (best seller).
3. Hasil: 3 varian teratas beserta alasan dan harga. Untuk pesanan bulk (>= 20), ada saran porsi campuran rasa (%).

Gemini hanya menerjemahkan kalimat menjadi tag. **Pemilihan varian dan harga tetap dari aturan**, sehingga AI tidak bisa
mengarang varian atau harga. Jika Gemini gagal, lambat (lewat 8 detik), atau tidak ada kunci, sistem otomatis memakai aturan saja.

## Isi folder
| File | Fungsi |
|---|---|
| `recommender.py` | Logika rekomendasi (aturan dan skor) |
| `variants.json` | Katalog varian, harga, dan tag rasa (sumber data: PIC UMKM) |
| `llm_extractor.py` | Lapisan Gemini (sanitasi input, validasi output, cache, batas waktu, fallback) |
| `api.py` | Endpoint FastAPI `POST /api/recommend-variant` |
| `coba_manual.py` | Uji coba interaktif di terminal |
| `eval_recommender.py` | Evaluasi 3 konfigurasi pada 20 kalimat uji (Hit@3, Top-1, Pelanggaran) |
| `test_*.py` | Tes otomatis (pytest) |
| `requirements.txt` | Paket wajib |
| `requirements-extra.txt` | Paket opsional (Gemini, python-dotenv) |
| `.env.example` | Contoh pengaturan. **Salin menjadi `.env` untuk menyimpan kunci** |

## Menjalankan
```bash
cd ai
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1      Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q                  # harus lulus semua
python coba_manual.py                # mode aturan
python -m uvicorn api:app --reload      # API, dokumentasi di http://127.0.0.1:8000/docs
```

### Mengaktifkan Gemini (opsional)
```bash
pip install google-genai python-dotenv
```
Salin `.env.example` menjadi `.env`, lalu isi `GEMINI_API_KEY=` dengan kunci dari aistudio.google.com.
Uji: `python coba_manual.py --llm` (baris pertama harus `LLM aktif: Gemini aktif`).

**Keamanan:** jangan pernah menaruh kunci di kode, di `.env.example`, atau di repo. File `.env` sudah dikecualikan lewat `.gitignore`.
Kunci hanya boleh ada di server (jangan di frontend). Jika kunci pernah terlihat orang lain (misalnya di tangkapan layar), hapus kunci itu
di Google AI Studio dan buat yang baru.

Jika kunci tidak valid, Google membalas galat `401 UNAUTHENTICATED` dan sistem otomatis memakai aturan (`Sumber tag: aturan`).

## Endpoint
`POST /api/recommend-variant`
```json
{ "jumlah_orang": 10, "jenis_acara": "arisan", "preferensi_rasa": "manis dan segar", "kadar_gula": "kurang_manis" }
```
Respons (ringkas):
```json
{
  "input": { "tag_terdeteksi": ["manis", "segar"], "tag_dihindari": [] },
  "sumber_tag": "aturan",
  "rekomendasi": [ { "id": "mangga", "nama": "Jus Mangga", "harga": 11000, "skor": 4.73, "alasan": ["cocok dengan preferensi: manis, segar", "best seller"] } ],
  "bulk": false
}
```
- `kadar_gula` (opsional): `normal`, `kurang_manis`, atau `tanpa_gula_tambahan`. Diteruskan ke pesanan, tidak mengubah urutan.
- `sumber_tag`: `ai` jika Gemini dipakai, `aturan` jika tidak.
- Jika `bulk` bernilai true, ada `porsi_saran_persen` (persen, bukan jumlah botol).
- CORS: atur alamat website di `JF_CORS_ORIGINS` (bawaan `localhost:5173` dan `localhost:3000`).
- Menu dari database: kirim daftar varian ke parameter `catalog` pada `recommend(...)` (format seperti `variants.json`).

## Pengaturan (environment variable)
| Nama | Fungsi |
|---|---|
| `GEMINI_API_KEY` | Kunci Gemini. Tanpa ini sistem memakai aturan saja |
| `JF_USE_LLM=0` | Matikan LLM |
| `JF_LLM_TIMEOUT` | Batas tunggu LLM dalam detik (bawaan 8) |
| `JF_GEMINI_MODEL` | Ganti nama model Gemini |
| `JF_CORS_ORIGINS` | Alamat website yang boleh memanggil API |

## Sumber data, API, dan library
| Jenis | Isi |
|---|---|
| Data | `variants.json`: harga dan deskripsi rasa dari PIC UMKM (Sandy Abdillah); tag rasa diturunkan dari deskripsi tersebut |
| Data penjualan | Porsi penjualan tiap varian dihitung dari **total jumlah botol (agregat)** pada laporan PO1-PO7 dan CFD milik UMKM. Dokumen aslinya memuat nama pelanggan, sehingga **tidak ada di repositori** |
| API/layanan AI | **Gemini API** (Google AI Studio, tier gratis), model bawaan `gemini-3.5-flash-lite`, lewat paket `google-genai`. Opsional dengan alur cadangan ke aturan |
| Library | FastAPI, Uvicorn, Pydantic, python-dotenv, pytest, httpx |
| Privasi | Hanya teks preferensi rasa yang dikirim ke Gemini; nomor telepon/email dibuang dan teks dipotong 300 karakter. Tanpa data pelanggan asli |

## Preprocessing
Sebelum diproses, teks preferensi dinormalkan (huruf kecil, spasi dirapikan). Sebelum dikirim ke Gemini, nomor telepon dan surel
dibuang dan teks dipotong 300 karakter (`sanitize()` di `llm_extractor.py`). Balasan Gemini diperiksa: hanya tag yang ada di daftar yang
diterima, selain itu dibuang.

## Pengujian
- 43 tes otomatis (`python -m pytest -q`): urutan varian untuk berbagai preferensi, penanganan rasa yang dihindari, kesesuaian katalog
  dan harga, saran porsi *bulk*, validasi input, serta alur cadangan saat Gemini gagal atau lambat.
- Uji lokal dengan Gemini (`python coba_manual.py --llm`, 19 Desember 2026, model bawaan): kalimat "manis tapi tidak eneg" menghasilkan
  tag diinginkan `manis` dan tag dihindari `creamy`, `kental` dengan `Sumber tag: ai`. Aturan saja hanya membaca `manis`.
  Kalimat "kental tapi tidak bikin eneg" juga dibaca sebagai kental yang diinginkan dan creamy yang dihindari.
- Saat kunci API ditolak (galat 401), sistem tetap menjawab dari aturan tanpa memutus alur.
- **Belum dilakukan:** perbandingan terukur antara aturan saja dan aturan + Gemini pada sekumpulan kalimat berlabel.

## Hasil evaluasi
Tiga konfigurasi dibandingkan pada **20 kalimat uji yang sama** (5 di antaranya memuat negasi) dengan metrik yang sama.
Jalankan: `python eval_recommender.py`

- **A**: varian terpopuler saja (mengabaikan teks preferensi)
- **B**: aturan tanpa penanganan negasi
- **C**: aturan lengkap (dipakai)

| Konfigurasi | Hit@3 | Top-1 | Pelanggaran@1 | Pelanggaran@3 |
|---|---|---|---|---|
| A. Terpopuler saja | 0,75 | 0,40 | 0,40 | 1,00 |
| B. Aturan tanpa negasi | 0,90 | 0,75 | 1,00 | 1,00 |
| C. Aturan lengkap (dipakai) | 0,95 | 0,85 | 0,60 | 0,80 |

**Hit@3**: minimal satu varian yang sesuai ada di tiga teratas. **Top-1**: varian teratas sesuai. **Pelanggaran@k**: proporsi kalimat
bernegasi yang k teratasnya masih memuat varian yang dihindari pelanggan (lebih kecil lebih baik).

C dipilih karena paling sesuai dengan preferensi (Top-1 naik dari 0,40 ke 0,85 dibanding A) dan penanganan negasi menurunkan
Pelanggaran@1 dari 1,00 ke 0,60 dibanding B. Nilai A pada Pelanggaran@1 tampak rendah hanya karena varian terlaris kebetulan jarang
termasuk yang dihindari; A tidak membaca preferensi sama sekali.

**Keterbatasan evaluasi:**
- Hanya 20 kalimat uji buatan penulis. Varian yang dianggap sesuai ditetapkan dari deskripsi rasa UMKM, sehingga hasil menunjukkan
  kesesuaian dengan pemetaan tim, bukan kepuasan pelanggan.
- Negasi hanya dikenali untuk kata asam dan manis dengan pola tertentu. "gak mau yang asam", "yang gak creamy", dan kalimat
  berbahasa Inggris ("not too sweet") belum terbaca benar oleh aturan.
- Kontribusi lapisan Gemini terhadap Hit@3 belum diukur (tes lapisan ini memakai klien tiruan).
- Tanpa preferensi, urutan bawaan belum mengikuti porsi penjualan (Avocado Choco Melt dapat berada di atas Jus Jambu).

## Asumsi dan batasan
- Harga dan deskripsi rasa dari PIC UMKM. Tag rasa diturunkan dari deskripsi tersebut.
- Saran porsi bulk memakai asumsi 1 orang = 1 botol. Penentuan jumlah botol sesuai budget dikerjakan fitur perencana paket bulk.
- Jenis acara saat ini belum memengaruhi urutan (belum ada data pendukung).
- Kata ambigu seperti "enek" ditafsirkan berbeda oleh aturan dan Gemini. Perlu dikonfirmasi ke UMKM.
- Prototype untuk demonstrasi dan validasi, belum untuk operasional produksi.
