# Frontend — Just Friends

Frontend website pelanggan dan dashboard admin menggunakan React + Vite.

## Folder penting
- `src/user/`: halaman pelanggan (Beranda, Menu, Bulk Order, Lokasi Stan, Pemesanan, Konfirmasi).
- `src/admin/`: dashboard admin (Ringkasan, Rekap Pesanan, Pesanan Ganda, Rekap Bulanan, Lokasi Stan, Menu & Info).
- `src/store/`: state UI/keranjang dan fungsi integrasi API.
- `src/lib/api.js`: helper HTTP untuk menghubungi backend.
- `src/data/`: katalog fallback dan pilihan acara/rasa.
- `public/assets/`: gambar/logo yang dipakai UI.

## Menjalankan
1. Pastikan PostgreSQL dan backend sudah berjalan.
2. Salin `.env.example` menjadi `.env`.
3. Atur `VITE_API_URL=http://localhost:5000/api`.
4. Jalankan:

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`. Untuk produksi/build: `npm run build`, hasil build ada di `dist/`.

## Cara frontend terhubung
- `App.jsx` memanggil `initializePublicData()` saat aplikasi dimuat.
- `src/lib/api.js` menambahkan base URL dan token JWT admin pada request.
- `src/store/store.js` memuat produk, pesanan, pengaturan dan stan dari API; aksi pemesanan dan admin mengirim perubahan kembali ke backend.
- Frontend tidak menyimpan password database. Login admin dikirim ke `POST /api/admin/login`; token disimpan pada localStorage browser.
- `localStorage` tetap digunakan untuk keranjang/draft lokal dan preferensi tampilan. Data pesanan resmi diambil dari backend.

## Environment
`VITE_API_URL` adalah alamat publik API, misalnya `http://localhost:5000/api`. Jangan pernah membuat `VITE_DATABASE_URL`, `VITE_PGPASSWORD`, atau memasukkan rahasia server ke environment frontend.
