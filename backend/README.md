# Backend API — Just Friends

Backend REST API untuk website pelanggan dan dashboard admin Just Friends.

## Teknologi

- Node.js + Express: API HTTP
- PostgreSQL + `pg`: penyimpanan data
- `bcryptjs`: hashing password admin
- `jsonwebtoken`: token login admin
- `express-rate-limit`: batas percobaan login dan pemesanan

## Peta file

| File | Fungsi |
|---|---|
| `src/server.js` | Mendefinisikan endpoint API, validasi pesanan, transaksi, laporan, dan login admin |
| `src/db.js` | Membaca konfigurasi `.env` dan membuat connection pool PostgreSQL |
| `src/middleware.js` | Memeriksa JWT dan role admin serta membentuk response JSON |
| `src/createAdmin.js` | Membuat/memperbarui akun admin dari `ADMIN_USERNAME` dan `ADMIN_PASSWORD` |
| `postman/Just-Friends-API.postman_collection.json` | Request untuk menguji endpoint API |
| `.env.example` | Template konfigurasi lokal; salin menjadi `.env` |

## Konfigurasi

Di folder `backend`, salin `.env.example` menjadi `.env`. Isi `PGPASSWORD` dengan password PostgreSQL yang benar. Konfigurasi contoh memakai variabel terpisah agar password yang memiliki simbol tidak perlu di-URL-encode. Pastikan `DATABASE_URL` kosong ketika memakai `PGHOST` / `PGPASSWORD`.

`ADMIN_USERNAME` dan `ADMIN_PASSWORD` adalah kredensial dashboard admin, bukan kredensial PostgreSQL. Password admin minimal 10 karakter. Baca [ADMIN-LOGIN.md](ADMIN-LOGIN.md) untuk membuat akun dan menangani error 429.

## Menjalankan

Pastikan database `justfriends` sudah dibuat dan `../database/schema.sql` serta `../database/seed.sql` sudah dijalankan.

```powershell
npm install
npm run admin:create
npm run dev
```

Health check: `http://localhost:5000/api/health`
Produk: `http://localhost:5000/api/products`

## Endpoint utama

- `GET /api/health` — status API dan koneksi database
- `GET /api/products` — katalog produk
- `GET /api/settings` — pengaturan toko
- `GET /api/booth` — status dan jadwal stan
- `POST /api/orders` — membuat pesanan
- `GET /api/orders/:publicToken` — detail pesanan publik
- `POST /api/admin/login` — login admin
- `/api/admin/*` — endpoint dashboard, memerlukan JWT admin

Root `/api` tidak harus menjadi endpoint. Jika `/api` menampilkan `Endpoint tidak ditemukan`, uji endpoint spesifik seperti `/api/health`.

## Troubleshooting

- `database: connected` pada `/api/health` berarti backend berhasil mengakses PostgreSQL.
- `client password must be a string`: periksa `.env`, kosongkan `DATABASE_URL` dan isi `PGPASSWORD`, lalu restart backend.
- `Request gagal (429)`: batas login 8 percobaan per 15 menit; tunggu, jangan menebak password.
- `401 Username atau password salah`: jalankan `npm run admin:create` dengan konfigurasi admin yang benar.
- `relation does not exist`: jalankan `database/schema.sql` dan kemudian `database/seed.sql` pada database `justfriends`.

## Modul rekomendasi dan deteksi

Logika fitur dipisah agar `server.js` hanya mengatur middleware dan memasang route.

```text
src/
├── routes/
│   ├── ai.routes.js                 # POST /api/ai/recommend dan /bulk-recommend
│   └── duplicate.routes.js          # GET /api/admin/orders/duplicates
├── controllers/
│   ├── ai.controller.js             # validasi request dan response
│   └── duplicate.controller.js      # controller deteksi pesanan ganda
└── services/
    ├── recommendation.service.js    # pencocokan preferensi dengan tag produk
    ├── bulk.service.js              # pembagian botol dan optimasi budget
    └── duplicate.service.js         # query pengelompokan pesanan di PostgreSQL
```

### API rekomendasi varian jus

`POST /api/ai/recommend`

```json
{
  "tastes": ["Manis", "Segar"],
  "query": "mangga"
}
```

### API rekomendasi bulk order

`POST /api/ai/bulk-recommend`

```json
{
  "guests": 100,
  "budget": 1000000,
  "tastes": ["Manis", "Segar"],
  "note": "Tidak terlalu manis"
}
```

### API deteksi pesanan ganda

`GET /api/admin/orders/duplicates` (wajib Bearer token admin). Response berisi grup nomor WhatsApp yang memiliki sedikitnya dua pesanan aktif dan belum ditandai aman (`flag_dismissed = false`). Ini adalah deteksi berbasis aturan, bukan model machine learning.

> Catatan metode: dua layanan rekomendasi pada implementasi ini merupakan sistem rule-based/optimasi berbasis tag, harga, stok, preferensi, dan budget. Keduanya belum merupakan model machine learning terlatih. Penamaan endpoint AI dipertahankan agar sesuai dengan integrasi antarmuka website.
