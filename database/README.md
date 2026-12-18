# Database — Just Friends

Database menggunakan PostgreSQL 14+.

## File
- `schema.sql`: membuat tipe status, tabel, indeks, trigger `updated_at`, dan view `monthly_variant_sales`.
- `seed.sql`: memasukkan katalog produk awal, status stan awal, dan teks minimum bulk order.

## Setup database baru (pgAdmin)
1. Buat database bernama `justfriends`.
2. Buka Query Tool database tersebut.
3. Jalankan seluruh `schema.sql`.
4. Setelah berhasil, jalankan seluruh `seed.sql`.

Urutan penting: schema dahulu, seed kemudian. Seed bukan migrasi dan tidak ditujukan untuk dijalankan berulang pada database yang sudah terisi.

## Relasi utama
- `products` 1—N `order_items`.
- `orders` 1—N `order_items`.
- `admin_users` menyimpan username dan hash password, bukan password asli.
- `booth_status` menyimpan satu status stan aktif.
- `booth_schedules` menyimpan agenda stan.
- `store_settings` menyimpan info pre-order/area pengantaran.

Backend adalah satu-satunya aplikasi yang mengakses database. Frontend berkomunikasi dengan backend melalui REST API.


## Memperbarui katalog Jus Mix pada database lama

Jika database sudah dibuat sebelum varian Jus Mix tersedia, jalankan file `migrations/20261218_add_juice_mix.sql` satu kali pada database PostgreSQL yang digunakan backend. File ini aman dijalankan ulang dan memastikan produk `mix` tersedia. Database baru yang dibuat dari `seed.sql` sudah menyertakan Jus Mix.
