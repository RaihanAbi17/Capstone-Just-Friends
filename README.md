# Just Friends — Fullstack + FastAPI AI + Docker

Paket ini menjalankan frontend, backend Node.js, dua service AI FastAPI, dan PostgreSQL menggunakan Docker Compose.

**Panduan instalasi Windows dan pengujian Postman:** buka [README-RUN-WINDOWS.md](README-RUN-WINDOWS.md).

## Struktur utama
- `frontend/` — React + Vite
- `backend/` — Node.js + Express, autentikasi admin, API dan integrasi AI
- `ai-services/ai-recommender/` — FastAPI rekomendasi varian jus
- `ai-services/ai-bulkorder/` — FastAPI rekomendasi bulk order dan pemeriksaan pesanan
- `database/` — schema dan seed PostgreSQL
- `docker-compose.yml` — orkestrasi seluruh service

## Endpoint utama
- `GET /api/health`
- `GET /api/products`
- `GET /api/settings`
- `GET /api/booth`
- `POST /api/admin/login`
- `POST /api/ai/recommend`
- `POST /api/ai/bulk-recommend`

## Keamanan
File `.env` sengaja tidak disertakan. Salin file `.env.example` dan `backend/.env.example` sesuai panduan. Jangan pernah mengunggah file `.env` atau secret ke GitHub.


## Integrasi AI deteksi pesanan ganda (Capstone)

Panduan setup secret, pembuatan admin, menjalankan Docker, dan pengujian tersedia di `PANDUAN-INTEGRASI-AI-ORDER-CHECKER.md`.


## Konfigurasi environment AI (Docker)

Untuk menjalankan seluruh aplikasi melalui Docker Compose, cukup isi file `.env` di folder utama.
`AI_INTERNAL_API_KEY` di file tersebut diteruskan oleh `docker-compose.yml` sebagai `INTERNAL_API_KEY` ke layanan `ai-order-checker`, `ai-bulkorder`, dan `ai-recommender`, serta dipakai backend untuk mengirim header `X-API-Key`. Ketiganya harus memakai nilai yang sama.

File `.env` di masing-masing folder layanan AI hanya digunakan jika layanan dijalankan langsung di luar Docker Compose. File tersebut bukan sumber konfigurasi saat `docker compose up` dijalankan. Jangan commit file `.env` atau membagikan nilai secret. Untuk konfigurasi Docker, salin `.env.example` di folder utama menjadi `.env`.


## Perubahan fitur jadwal stan dan bulk order

- Admin dapat menghapus jadwal stan melalui tombol **Hapus**.
- Jadwal dengan tanggal sebelum hari ini tetap terlihat di dashboard admin dengan label **Event selesai**, sehingga dapat dihapus setelah acara selesai.
- Endpoint admin `GET /api/admin/schedules` digunakan untuk memuat seluruh jadwal (termasuk jadwal lampau); endpoint publik tetap hanya menampilkan jadwal mendatang.
- Bulk order menampilkan nilai awal 20 tamu.
- Jumlah di bawah 20 menampilkan peringatan dan tombol rekomendasi dinonaktifkan.
- Backend juga menolak permintaan bulk order di bawah 20 tamu agar aturan tidak hanya bergantung pada validasi frontend.

Setelah mengganti file, rebuild layanan:

```powershell
docker compose up -d --build backend frontend
```

Kemudian hard refresh browser dengan `Ctrl + Shift + R`.
