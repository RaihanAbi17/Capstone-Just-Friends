# API Contract — Just Friends

Base URL lokal: `http://localhost:5000/api`
Format response umum: `{ "status": "success", "data": ... }` atau `{ "status": "failed", "message": "..." }`.

## Public
| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/health` | Memeriksa API dan koneksi PostgreSQL |
| GET | `/products` | Katalog produk |
| GET | `/settings` | Info pre-order |
| GET | `/booth` | Status stan dan jadwal |
| POST | `/orders` | Membuat pesanan |
| GET | `/orders/:publicToken` | Melihat konfirmasi pesanan |

## Admin (JWT)
Header: `Authorization: Bearer <token>`

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/admin/login` | Login admin |
| GET | `/admin/me` | Validasi sesi |
| POST | `/admin/logout` | Logout client |
| GET | `/admin/orders` | Daftar pesanan |
| PATCH | `/admin/orders/:id` | Ubah status / tandai pesanan aman |
| GET | `/admin/orders/duplicates` | Grup nomor WhatsApp berulang |
| GET | `/admin/summary` | Ringkasan dashboard |
| GET | `/admin/reports/monthly?year=2026` | Rekap per bulan |
| GET | `/admin/products` | Semua menu |
| PATCH | `/admin/products/:id` | Ubah harga/ketersediaan |
| PUT | `/admin/booth` | Ubah status/lokasi stan |
| PUT | `/admin/settings` | Ubah informasi pre-order |
| POST | `/admin/schedules` | Tambah jadwal stan |
| DELETE | `/admin/schedules/:id` | Hapus jadwal stan |

## Create order request
```json
{
  "name": "Nama pelanggan",
  "phone": "081234567890",
  "date": "2026-12-20",
  "purpose": "Arisan",
  "address": "Alamat lengkap",
  "addressNote": "Patokan",
  "mapUrl": "https://maps.app.goo.gl/...",
  "note": "",
  "items": { "mangga": 2, "jambu": 1 }
}
```
Harga dan total dari browser tidak dipercaya; backend mengambil harga produk dan menghitung ulang.
