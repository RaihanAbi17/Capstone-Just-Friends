# Just Friends: Website Pre-Order

Website pemasaran dan pemesanan pre-order Just Friends (capstone A26-CS235, Asah 2026).
Dibangun dengan React 18 + Vite 6. Tampilan pelanggan mengikuti Figma **"Design User"**.

Frontend saja: pesanan, keranjang, dan pengaturan admin disimpan di `localStorage` browser (belum ada backend).

## Menjalankan

Butuh Node.js 18 atau lebih baru.

```bash
npm install
cp .env.example .env   # opsional, untuk mengganti nomor WA / akun demo admin
npm run dev            # server pengembangan (http://localhost:5173)
npm run build          # build produksi ke folder dist/
npm run preview        # coba hasil build
npm run lint           # cek kualitas kode (ESLint)
```

## Struktur folder

```
just-friends-react/
├── index.html               Template HTML (meta SEO, font, favicon)
├── vite.config.js           Konfigurasi Vite + alias import "@/"
├── eslint.config.js         Aturan lint
├── jsconfig.json            Dukungan alias "@/" di editor
├── .env.example             Contoh variabel lingkungan
├── docs/ARCHITECTURE.md     Penjelasan arsitektur & cara menambah fitur
├── public/
│   ├── favicon.svg
│   └── assets/              Foto produk, logo, hero/ (botol), deco/ (ornamen)
└── src/
    ├── main.jsx             Titik masuk: memuat gaya global & merender <App />
    ├── App.jsx              Memilih sisi user atau admin berdasarkan rute
    │
    ├── config/              app.config.js (CONFIG, env), routes.js (daftar rute)
    ├── data/                products.js, content.js, defaults.js, mock/
    ├── lib/                 Logika murni tanpa React: format, phone, whatsapp,
    │                        maps, recommend, bulkPlanner, orderFlags
    ├── store/               State global + localStorage: store, menu, cart
    ├── router/              Hash router: useRoute, navigate, goSection, Link
    ├── components/          Komponen bersama user & admin: Logo, Toaster
    ├── styles/              Gaya global: tokens, base, components
    │
    ├── user/                ── SISI PELANGGAN ──
    │   ├── UserApp.jsx      Header + halaman + footer + keranjang
    │   ├── layout/          Header, Footer, CartBar, BoothBanner
    │   ├── components/      Bottle, BottleArt, ProductCard, ProductImage, NotifyButton, Stepper
    │   ├── pages/           MenuPage, BulkPage, BoothPage
    │   │   ├── home/        HomePage + sections/ (Hero, Why, Menu, Bulk, Steps, FunFact, Credits…)
    │   │   └── order/       OrderPage, ConfirmPage
    │   └── styles/user.css
    │
    └── admin/               ── DASHBOARD ADMIN (dimuat terpisah / lazy) ──
        ├── AdminApp.jsx     Cek login lalu tampilkan tab dashboard
        ├── layout/          AdminLayout (sidebar), adminTabs
        ├── pages/           Login, Overview, Orders, Monthly, BoothAdmin, MenuSettings
        ├── components/      Stat, StatusPill
        ├── utils/           orders.js (rekap), exportCsv.js
        └── styles/admin.css
```

Aturan sederhananya: **`user/` dan `admin/` tidak saling import.** Yang dipakai keduanya ada di `config`, `data`, `lib`, `store`, `router`, `components`, dan `styles`.

## Halaman (hash routing)

| Rute | Isi |
|---|---|
| `#/` | Beranda: hero, kenapa Just Friends, menu, bulk order + asisten AI, cara pesan, fun fact, credits |
| `#/menu` | Rekomendasi varian berdasarkan rasa + pencarian |
| `#/bulk` | Asisten Paket AI (isi data → AI menghitung → hasil) |
| `#/stan` | Lokasi stan/booth (status buka, alamat, jam, peta, jadwal) |
| `#/order` → `#/konfirmasi` | Formulir tervalidasi, simpan pesanan, tautan WhatsApp |
| `#/admin` | Login demo, lalu `#/admin/ringkasan`, `pesanan`, `bulanan`, `stan`, `menu` |

## Variabel lingkungan

| Nama | Default | Kegunaan |
|---|---|---|
| `VITE_WA_NUMBER` | `6281257087916` | Nomor WhatsApp admin (format internasional tanpa +) |
| `VITE_INSTAGRAM`, `VITE_TIKTOK` | `justfriends.drink` | Akun media sosial |
| `VITE_ADMIN_USER`, `VITE_ADMIN_PASS` | `admin` / `justfriends` | Akun demo dashboard admin |

Semua variabel `VITE_*` ikut terbawa ke browser. Login admin di prototype ini **bukan** keamanan sungguhan.

## Perlu dikonfirmasi PIC (nilai sementara)
- Area pengantaran dan jadwal pre-order (diisi lewat admin: Menu & Info)
- Ambang deteksi: selisih 60 menit, maksimal 100 botol/pesanan (`src/config/app.config.js`)
- Minimum bulk order: 20 botol

## Lokasi stan (booth)
Admin mengisi nama acara, alamat, jam, tautan Google Maps, dan titik GPS (tombol "Pakai lokasi saya sekarang", jalankan dari HP di lokasi), lalu menekan "Buka stan & umumkan". Pelanggan melihatnya di `#/stan` dan banner beranda.

**Keterbatasan:** tanpa backend, data hanya sinkron antar tab di browser yang sama. Agar pelanggan di perangkat lain ikut melihat, simpan `booth`, `schedule`, dan `orders` (lihat `src/store/store.js`) ke database/API (mis. Firebase, Supabase). Akses GPS browser hanya berjalan di HTTPS atau `localhost`.
