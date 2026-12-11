# Just Friends — Fullstack

Project website Just Friends dengan frontend React + Vite, backend Node.js + Express, dan PostgreSQL.

## Struktur backend

```text
backend/
└── src/
    ├── server.js
    ├── db.js
    ├── middleware.js
    ├── routes/
    │   ├── ai.routes.js
    │   └── duplicate.routes.js
    ├── controllers/
    │   ├── ai.controller.js
    │   └── duplicate.controller.js
    └── services/
        ├── recommendation.service.js
        ├── bulk.service.js
        └── duplicate.service.js
```

- `server.js`: konfigurasi Express dan pemasangan route.
- `db.js`: koneksi PostgreSQL.
- `middleware.js`: autentikasi JWT admin, wrapper async, dan format response.
- `routes/`: daftar endpoint dan middleware route.
- `controllers/`: validasi input dan pengaturan response HTTP.
- `services/`: logika bisnis dan query database.

## Tiga fitur rekomendasi/deteksi

| Fitur | Endpoint | Implementasi |
|---|---|---|
| Rekomendasi varian jus | `POST /api/ai/recommend` | Mencocokkan preferensi rasa dan kata kunci dengan tag/deskripsi produk yang tersedia |
| Rekomendasi Bulk Order | `POST /api/ai/bulk-recommend` | Menghitung kombinasi varian, jumlah botol, dan penyesuaian budget |
| Deteksi pesanan ganda | `GET /api/admin/orders/duplicates` | Mengelompokkan pesanan aktif berdasarkan nomor WhatsApp; wajib token admin |

**Catatan metode:** dua fitur rekomendasi pada versi ini menggunakan algoritma rule-based/optimasi, bukan model machine learning yang dilatih. Fitur deteksi pesanan ganda juga berbasis aturan database. Nama endpoint `/api/ai` digunakan untuk menghubungkan fitur asisten rekomendasi di antarmuka; jangan menyebutnya model ML terlatih dalam laporan sebelum model tersebut benar-benar dibuat dan dievaluasi.

## Menjalankan aplikasi

1. Buat database PostgreSQL bernama `justfriends`.
2. Jalankan `database/schema.sql`, lalu `database/seed.sql` pada database tersebut.
3. Buka terminal di folder `backend`, salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL dan `JWT_SECRET`.
4. Jalankan:

   ```bash
   npm install
   npm run admin:create
   npm run dev
   ```

5. Buka terminal kedua di folder `frontend`, lalu jalankan:

   ```bash
   npm install
   npm run dev
   ```

Frontend berjalan di `http://localhost:5173`; backend di `http://localhost:5000`.

## Pengujian API dengan Postman

Import `backend/postman/Just-Friends-API.postman_collection.json` ke Postman. Jalankan `Health` dan `Products` terlebih dahulu. Untuk endpoint admin, jalankan `Admin Login`; token otomatis disimpan ke collection variable `token`. Setelah itu jalankan `Admin - Deteksi Pesanan Ganda`.

Request contoh rekomendasi varian:

```json
{
  "tastes": ["Manis", "Segar"],
  "query": ""
}
```

Request contoh bulk order:

```json
{
  "guests": 100,
  "budget": 1000000,
  "tastes": ["Manis", "Segar"],
  "note": "Tidak terlalu manis"
}
```

## Dokumentasi tambahan

- Detail API dan struktur backend: `backend/README.md`.
- Skema dan data awal PostgreSQL: `database/schema.sql` dan `database/seed.sql`.
- Contoh request Postman: `backend/postman/Just-Friends-API.postman_collection.json`.
