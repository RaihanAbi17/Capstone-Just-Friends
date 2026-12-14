# AI: Rekomendasi Varian Just Friends

Komponen AI untuk website pre-order Just Friends. Menyarankan varian jus berdasarkan jumlah orang, jenis acara,
dan preferensi rasa pelanggan. Dikerjakan oleh Muhajir Alhamdi (AI Engineer, tim A26-CS235).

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
uvicorn api:app --reload             # API, dokumentasi di http://127.0.0.1:8000/docs
```

### Mengaktifkan Gemini (opsional)
```bash
pip install google-genai python-dotenv
```
Salin `.env.example` menjadi `.env`, lalu isi `GEMINI_API_KEY=` dengan kunci dari aistudio.google.com.
Uji: `python coba_manual.py --llm` (baris pertama harus `LLM aktif: Gemini aktif`).

**Keamanan:** jangan pernah menaruh kunci di kode, di `.env.example`, atau di repo. File `.env` sudah dikecualikan lewat `.gitignore`.
Kunci hanya boleh ada di server (jangan di frontend).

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

## Asumsi dan batasan
- Harga dan deskripsi rasa dari PIC UMKM. Tag rasa diturunkan dari deskripsi tersebut.
- Saran porsi bulk memakai asumsi 1 orang = 1 botol. Penentuan jumlah botol sesuai budget dikerjakan fitur perencana paket bulk.
- Jenis acara saat ini belum memengaruhi urutan (belum ada data pendukung).
- Kata ambigu seperti "enek" ditafsirkan berbeda oleh aturan dan Gemini. Perlu dikonfirmasi ke UMKM.
- Prototype untuk demonstrasi dan validasi, belum untuk operasional produksi.
