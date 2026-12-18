# Perbaikan autentikasi Swagger FastAPI

## Mengapa sebelumnya mendapat HTTP 401?

Endpoint FastAPI memerlukan header `X-API-Key`. Swagger UI sebelumnya tidak mengirim header itu, karena fungsi autentikasi hanya memakai `Header(...)` biasa sehingga skema autentikasi tidak ditampilkan sebagai tombol **Authorize** di Swagger.

## Yang diperbaiki

Kedua API sekarang mendeklarasikan `X-API-Key` menggunakan `APIKeyHeader` dari FastAPI:

- AI Recommender: `POST /api/recommend-variant`
- AI Bulk Order: `POST /rekomendasi-paket`, `POST /periksa-pesanan`, `POST /periksa-semua`

Setelah container dibuat ulang, buka `/docs`, klik **Authorize**, masukkan nilai `AI_INTERNAL_API_KEY` dari root `.env`, lalu klik **Authorize** dan **Close**. Jangan memasukkan awalan `Bearer`; tempel nilai key saja.

## Pastikan satu secret yang sama

Root `.env`:
```env
AI_INTERNAL_API_KEY=secret-acak-milikmu
```

`docker-compose.yml` meneruskan nilai yang sama sebagai:
- `backend` -> `AI_INTERNAL_API_KEY`
- `ai-recommender` -> `INTERNAL_API_KEY`
- `ai-bulkorder` -> `INTERNAL_API_KEY`

Backend otomatis mengirim header `X-API-Key` ke kedua FastAPI. Saat menguji endpoint backend Node.js, jangan tambahkan key di request browser/Postman; autentikasi internal dilakukan oleh backend.

## Terapkan perubahan

Dari folder yang berisi `docker-compose.yml`:

```bash
docker compose config --quiet
docker compose up -d --build --force-recreate backend ai-recommender ai-bulkorder
docker compose ps
```

Kemudian uji `/docs` pada port 8001 dan 8002. Tombol **Authorize** harus terlihat.

## Keamanan

Jangan commit `.env`. Jika key pernah dibagikan atau tertanam di arsip/riwayat chat, buat key baru dan perbarui root `.env`, lalu recreate ketiga container.
