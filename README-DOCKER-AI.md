# Just Friends — Fullstack + FastAPI AI + Docker

## Arsitektur
- Frontend React/Vite dilayani Nginx pada `http://localhost:5173`.
- Backend Node.js/Express pada `http://localhost:5000`; frontend memakai jalur `/api`.
- AI Recommender FastAPI internal pada service `ai-recommender:8000`.
- AI Bulk Order FastAPI internal pada service `ai-bulkorder:8000`.
- PostgreSQL 16 pada service `database:5432`.

Backend Node.js adalah pintu masuk frontend, mengelola autentikasi dan database, lalu meneruskan permintaan rekomendasi/bulk ke FastAPI. Implementasi rule-based JavaScript untuk dua fitur tersebut telah dihapus. Algoritma Python tetap mengikuti kode sumber AI yang disertakan; AI Recommender sendiri masih memiliki baseline/fallback aturan di dalam Python dan Gemini opsional.

## Persiapan pertama
1. Instal Docker Desktop dan jalankan.
2. Salin `.env.example` menjadi `.env` di folder root.
3. Isi `DB_PASSWORD` dan `AI_INTERNAL_API_KEY` dengan nilai acak yang kuat. Isi `GEMINI_API_KEY` jika ingin mengaktifkan fitur Gemini.
4. Salin `backend/.env.example` menjadi `backend/.env`, lalu isi `JWT_SECRET`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` untuk akun admin. `PGPASSWORD` di file ini tidak dipakai Compose karena Compose menyuntikkan password database dari root `.env`.
5. Pastikan tidak ada `.env` berisi rahasia yang di-commit ke Git.

## Jalankan seluruh sistem
Dari folder yang berisi `docker-compose.yml`:
```bash
docker compose build
docker compose up -d
docker compose ps
```
Frontend: `http://localhost:5173`
Backend health: `http://localhost:5000/api/health`
Swagger AI Recommender: `http://localhost:8001/docs`
Swagger AI Bulk Order: `http://localhost:8002/docs`

## Membuat akun admin
Setelah database aktif dan backend berjalan, buat akun admin dari terminal:
```bash
docker compose exec backend npm run admin:create
```
Isi kredensial yang sudah disiapkan pada `backend/.env`. Jangan gunakan password contoh.

## Log dan berhenti
```bash
docker compose logs -f
docker compose logs -f backend ai-recommender ai-bulkorder
docker compose down
```
`docker compose down` mempertahankan volume database. Jangan jalankan `docker compose down -v` kecuali memang ingin menghapus data database Docker.

## Endpoint Node.js
- `POST /api/ai/recommend` — meneruskan request ke FastAPI Recommender. Kirim `jumlahOrang`, `jenisAcara`, `preferensiRasa`, dan opsional `kadarGula`.
- `POST /api/ai/bulk-recommend` — meneruskan `guests`, `budget`, opsional `tastes`, `note`, `jenisAcara` ke FastAPI Bulk Order.
- `POST /api/admin/orders/duplicates/analyze-ai` — analisis historis order via FastAPI Bulk Order (memerlukan autentikasi admin).
- `GET /api/admin/orders/duplicates` — ringkasan grup nomor telepon berulang dari query database, tetap dipertahankan sebagai laporan administratif.

## Catatan integrasi penting
1. AI Recommender membaca katalog `ai-services/ai-recommender/variants.json`; katalog ini adalah data sumber model AI saat ini. PostgreSQL tetap menjadi sumber data harga dan transaksi aktual backend. Sebelum produksi, samakan ID/nama/harga/availability katalog Python dengan tabel `products`; jangan menganggap keduanya otomatis sinkron.
2. AI Bulk Order memiliki menu/harga internal dalam `bulk_recommender.py`. Periksa dan sinkronkan dengan tabel `products` sebelum dipakai untuk transaksi nyata. Hasil rekomendasi bukan harga final transaksi. Backend tetap menghitung total pesanan berdasarkan harga PostgreSQL ketika order disimpan.
3. AI Recommender dan AI Bulk Order menerima data tanpa nama atau nomor telepon pelanggan. Deteksi pesanan mengambil riwayat di Node.js dan mengirim field yang dibutuhkan ke endpoint internal AI.
4. API AI tidak dipublikasikan ke host; komunikasi antarlayanan menggunakan jaringan Docker internal dan `X-API-Key`.
5. Jika database sudah pernah diinisialisasi dalam volume, skrip `database/schema.sql` dan `seed.sql` tidak dijalankan ulang otomatis. Untuk database baru, init berjalan otomatis.
6. Frontend build memakai `/api` melalui Nginx proxy. Jika kode frontend memiliki URL backend yang di-hardcode, sesuaikan menjadi `/api` agar kompatibel dengan container.

## Pengujian manual
```bash
curl -X POST http://localhost:5000/api/ai/recommend \
  -H "Content-Type: application/json" \
  -d '{"jumlahOrang":30,"jenisAcara":"ulang tahun","preferensiRasa":"manis dan segar","kadarGula":"kurang_manis"}'

curl -X POST http://localhost:5000/api/ai/bulk-recommend \
  -H "Content-Type: application/json" \
  -d '{"guests":50,"budget":750000,"tastes":["segar","manis"],"jenisAcara":"ulang tahun"}'
```

## Batasan yang perlu diuji sebelum rilis
- Jalankan tes fungsi Python dari masing-masing folder dan uji semua endpoint melalui Swagger.
- Cocokkan skema request/response AI dengan komponen frontend yang benar-benar memanggil endpoint.
- Uji nilai harga, jumlah minimum bulk, dan katalog dengan pemilik UMKM.
- Untuk deployment publik, tambahkan HTTPS/reverse proxy dan kebijakan rotasi secret.
