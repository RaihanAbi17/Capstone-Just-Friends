# Perubahan Just Friends

1. Link `Admin` pada footer halaman publik dihapus. Login admin tetap tersedia melalui hash route `http://localhost:5173/#/admin`.
2. Halaman Menu menggunakan endpoint backend `/api/ai/recommend` dengan input preferensi kategori dan teks pencarian.
3. Permintaan rekomendasi diberi jeda 350 ms agar tidak mengirim request pada setiap ketikan.
4. Saat ada preferensi atau kata pencarian, kartu yang ditampilkan dibatasi ke hasil rekomendasi layanan AI. Saat filter kosong, katalog lengkap tetap ditampilkan.
5. Layanan recommender tidak lagi memasukkan varian tanpa tag rasa yang cocok, dan varian yang mengandung rasa yang dihindari tidak ditampilkan.
6. Ada penanda sumber hasil: Gemini atau pencocokan otomatis berbasis aturan.

## Menjalankan

- Pertahankan file `.env` lokal milikmu. File `.env` sengaja tidak disertakan di ZIP untuk melindungi password, JWT secret, dan API key.
- Jalankan PostgreSQL, backend Express, dan layanan FastAPI `ai-recommender` sesuai konfigurasi project.
- Jalankan frontend dengan `npm install` lalu `npm run dev`.
- Buka `http://localhost:5173/#/admin` untuk login admin.

## Catatan verifikasi

Logika rekomendasi Python telah diuji untuk kata `creamy`, `asam`, `manis`, dan `tidak terlalu asam`. Build frontend belum dapat diverifikasi di lingkungan ini karena instalasi dependency npm mengalami timeout.
