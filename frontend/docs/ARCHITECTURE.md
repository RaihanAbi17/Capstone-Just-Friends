# Arsitektur

## Gambaran besar

```
main.jsx ──► App.jsx ──┬─► user/UserApp.jsx   (dimuat langsung)
                       └─► admin/AdminApp.jsx (lazy: chunk JS & CSS terpisah)
                 │
     dipakai bersama: config · data · lib · store · router · components · styles
```

- **`App.jsx`** membaca rute dari `useRoute()`. Rute `/admin` atau `/admin/*` menuju `AdminApp`. Rute lain menuju `UserApp`.
- **`AdminApp`** dimuat dengan `React.lazy`. Saat build, Vite membuat file `AdminApp-*.js` dan `AdminApp-*.css` sendiri. Pelanggan yang membuka beranda tidak ikut mengunduhnya.
- **Toaster** dipasang sekali di `App`, jadi `toast()` bisa dipanggil dari user maupun admin.

## Lapisan kode

| Folder | Isi | Boleh import dari |
|---|---|---|
| `config/` | Konstanta aplikasi, env, daftar rute | (tidak ada) |
| `data/` | Data statis: produk, konten, nilai awal | `config` |
| `lib/` | Fungsi murni (tanpa React), mudah diuji | `config`, `data` |
| `store/` | State global + localStorage | `config`, `data` |
| `router/` | Hash router | `config` |
| `components/` | Komponen bersama user & admin | lapisan di atas |
| `user/`, `admin/` | Fitur per sisi aplikasi | semua lapisan bersama, **tidak saling import** |

Gunakan alias `@/` untuk import lintas folder (`import { money } from '@/lib/format'`). Untuk file di folder yang sama, pakai path relatif (`./sections/HeroSection`).

## Gaya (CSS)

Urutan muat menentukan cascade, jadi jangan diubah:

1. `src/styles/index.css`: `tokens.css` (warna, font) → `base.css` (reset) → `components.css` (tombol, kartu, formulir, toast)
2. `src/user/styles/user.css`: diimpor oleh `UserApp`
3. `src/admin/styles/admin.css`: diimpor oleh `AdminApp` (lazy)

Warna dan font hanya lewat variabel di `tokens.css` (sumber: Figma "Foundations & Components").

## Alur data pesanan

```
ProductCard / BulkPage ──addQty/setCart──► store.cart
OrderPage ── validasi ──► store.orders (+ lastOrderId) ──► ConfirmPage ──► waMessage → wa.me
Admin OrdersPage ◄── store.orders ── detectFlags (lib/orderFlags) menandai pesanan ganda/tak wajar
Admin MenuSettings ──► store.overrides ──► useMenu() (harga & ketersediaan di sisi user)
```

## Cara menambah…

- **Halaman user baru:** buat `src/user/pages/NamaPage.jsx`, tambah rute di `config/routes.js`, lalu daftarkan di objek `PAGES` pada `user/UserApp.jsx`.
- **Tab admin baru:** buat `src/admin/pages/NamaPage.jsx`, tambah id di `ADMIN_TABS` (`config/routes.js`) dan di `admin/layout/adminTabs.js`, lalu render di `AdminApp.jsx`.
- **Varian jus baru:** tambah objek di `data/products.js` dan fotonya di `public/assets/`. Bila punya foto botol tanpa latar, daftarkan juga di `BOTTLES` (`user/components/Bottle.jsx`).

## Menuju backend

Semua akses data lewat `src/store/`. Saat backend siap, ganti `read()`/`setState()` di `store/store.js` dengan panggilan API, tanpa perlu mengubah halaman. Login admin juga perlu dipindah ke server (`admin/pages/LoginPage.jsx` saat ini membandingkan dengan `CONFIG`).
