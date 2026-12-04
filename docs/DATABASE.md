# Rancangan Database Just Friends (PostgreSQL)

Status: **draf untuk disepakati**. Belum ada backend; website masih memakai `localStorage`.

File: [`database/schema.sql`](../database/schema.sql) (tabel) dan [`database/seed.sql`](../database/seed.sql) (data awal).

```bash
createdb justfriends
psql justfriends -v ON_ERROR_STOP=1 -f database/schema.sql -f database/seed.sql
```

## Relasi

```mermaid
erDiagram
  orders ||--|{ order_items : berisi
  products ||--o{ order_items : dipesan
  admin_users { int id }
  booth_status { bool id }
  booth_schedules { int id }
  store_settings { bool id }
```

## Tabel

| Tabel | Isi | Pengganti di `localStorage` |
|---|---|---|
| `products` | Menu, harga, ketersediaan | `frontend/src/data/products.js` + `overrides` |
| `orders` | Data pemesan, alamat, status | `orders` |
| `order_items` | Varian & jumlah per pesanan | `orders[].items` |
| `booth_status` | Stan yang sedang buka (1 baris) | `booth` |
| `booth_schedules` | Jadwal stan mendatang | `schedule` |
| `store_settings` | Minimum bulk, area, jadwal pre-order (1 baris) | `info` |
| `admin_users` | Akun admin (password di-hash) | `CONFIG.adminUser/adminPass` |

`cart` dan `orderDraft` tetap di browser pelanggan.

## Usulan endpoint API

| Metode & path | Untuk | Akses |
|---|---|---|
| `GET /api/products` | Daftar menu | publik |
| `GET /api/settings` | Info pre-order | publik |
| `GET /api/booth` | Status stan + jadwal | publik |
| `POST /api/orders` | Buat pesanan | publik |
| `GET /api/orders/:publicToken` | Halaman konfirmasi | publik (pakai token) |
| `POST /api/admin/login`, `POST /api/admin/logout` | Sesi admin | publik / admin |
| `GET /api/admin/orders` | Rekap + filter | admin |
| `PATCH /api/admin/orders/:id` | Ubah status / tandai aman | admin |
| `GET /api/admin/reports/monthly` | Rekap bulanan | admin |
| `PATCH /api/admin/products/:id` | Harga & ketersediaan | admin |
| `PUT /api/admin/booth`, `PUT /api/admin/settings` | Stan & info | admin |
| `POST`, `DELETE /api/admin/schedules` | Jadwal stan | admin |

Contoh badan `POST /api/orders`:

```json
{
  "name": "Nadia",
  "phone": "081234567890",
  "date": "2026-12-10",
  "purpose": "Arisan",
  "address": "Jl. Melati No. 5",
  "addressNote": "Pagar hijau",
  "mapUrl": null,
  "note": "",
  "items": { "mangga": 2 }
}
```

## Aturan keamanan untuk backend

- **Harga dan total dihitung di server** dari tabel `products`. Jangan percaya angka dari browser.
- Tolak varian yang `is_available = false`.
- Simpan pesanan dan item-nya dalam **satu transaksi**.
- Pakai query berparameter (mencegah SQL injection).
- Password admin disimpan sebagai hash bcrypt/argon2; sesi memakai cookie `HttpOnly`.
- Batasi jumlah permintaan di `POST /api/orders` dan login (cegah spam & tebak password).
- `DATABASE_URL` hanya di server, tidak pernah di variabel `VITE_*` atau di GitHub.
- Tabel `orders` berisi data pribadi (nama, nomor, alamat): jangan masukkan data asli ke repo.

## Belum dicakup
- **"Ingatkan saya":** sekarang hanya tersimpan di perangkat pelanggan. Untuk benar-benar mengirim pengingat, formulirnya perlu meminta nomor WhatsApp dulu.
- **Pembayaran:** masih lewat chat WhatsApp.
- **Penanda pesanan ganda:** tidak disimpan; dihitung backend dari data pesanan (logika ada di `frontend/src/lib/orderFlags.js`).
