# Menjalankan Just Friends Fullstack + FastAPI AI di Windows

## Isi paket
- `frontend/`: React + Vite (Nginx dalam Docker)
- `backend/`: Node.js + Express
- `ai-services/ai-recommender/`: FastAPI rekomendasi varian
- `ai-services/ai-bulkorder/`: FastAPI bulk order dan pemeriksaan pesanan
- `database/`: skema dan seed PostgreSQL
- `docker-compose.yml`: menjalankan seluruh service
- `backend/postman/Just-Friends-API.postman_collection.json`: collection pengujian

## A. Persiapan pertama
1. Instal dan jalankan Docker Desktop.
2. Ekstrak ZIP ke folder kerja, misalnya `D:\\JustFriends`.
3. Buka folder utama hasil ekstrak di VS Code. Folder utama harus berisi `docker-compose.yml`.
4. Salin `.env.example` menjadi `.env` pada folder utama.
5. Salin `backend/.env.example` menjadi `backend/.env`.
6. Opsional: salin `frontend/.env.example` menjadi `frontend/.env` jika ingin mengatur nomor WhatsApp/sosial media.

Buat secret acak dari PowerShell (jalankan perintah dua kali untuk dua nilai berbeda):

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

- Masukkan satu nilai acak ke `AI_INTERNAL_API_KEY` di root `.env`.
- Masukkan nilai acak lain ke `JWT_SECRET` di `backend/.env`.
- Isi `DB_PASSWORD` di root `.env` dengan password database kuat tanpa tanda `#`.
- Isi `PGPASSWORD` di `backend/.env` dengan nilai yang sama dengan `DB_PASSWORD` (Compose juga menginjeksi nilai root saat runtime).
- Isi `ADMIN_USERNAME` dan `ADMIN_PASSWORD` di `backend/.env`. Password admin minimal 10 karakter.
- `GEMINI_API_KEY` boleh kosong. Tanpa Gemini, AI menggunakan jalur fallback yang tersedia di kode Python. Isi jika ingin mengaktifkan integrasi Gemini.

Penting: `AI_INTERNAL_API_KEY` hanya perlu ditetapkan di root `.env`. Docker Compose meneruskan nilai yang sama ke backend dan kedua service FastAPI. Jangan gunakan nilai contoh atau membagikan secret.

## B. Jalankan semua service
Buka terminal VS Code di folder utama proyek:

```powershell
docker compose config
docker compose up -d --build
docker compose ps
```

Tunggu sampai database, `ai-recommender`, dan `ai-bulkorder` berstatus `healthy`; backend dan frontend berstatus `Up`.

Alamat lokal:
- Frontend: http://localhost:5173
- Backend health: http://localhost:5000/api/health
- Backend API info: http://localhost:5000/api
- Swagger Recommender: http://localhost:8001/docs
- Swagger Bulk Order: http://localhost:8002/docs

## C. Buat akun admin
Setelah backend dan database berjalan:

```powershell
docker compose exec backend npm run admin:create
```

Akun dibuat/diperbarui sesuai `ADMIN_USERNAME` dan `ADMIN_PASSWORD` di `backend/.env`.

## D. Uji backend
Gunakan Postman:

1. Import `backend/postman/Just-Friends-API.postman_collection.json`.
2. Buka collection variables. `baseUrl` harus `http://localhost:5000`.
3. Pastikan `adminUsername` sama dengan `ADMIN_USERNAME` di `backend/.env`.
4. Isi `adminPassword` dengan `ADMIN_PASSWORD` di `backend/.env`.
5. Jalankan `Health`, `Products`, `Settings`, dan `Booth`.
6. Jalankan `Admin Login` dengan method POST. Script request menyimpan token ke collection variable `token` jika respons HTTP 200.
7. Jalankan request admin setelah login.
8. Jalankan dua request AI melalui backend.

Endpoint penting:
- `GET /api/health`
- `POST /api/admin/login` (bukan GET)
- `POST /api/ai/recommend`
- `POST /api/ai/bulk-recommend`
- `POST /api/orders`

Contoh body login:

```json
{"username":"AdminFriends","password":"isi-password-dari-backend-env"}
```

Contoh body rekomendasi:

```json
{"jumlahOrang":25,"jenisAcara":"Arisan","preferensiRasa":"Creamy dan Segar","kadarGula":"normal"}
```

Contoh body bulk:

```json
{"guests":50,"budget":750000,"tastes":["Segar","Creamy"],"note":"Untuk acara pernikahan","jenisAcara":"Pernikahan"}
```

## E. Periksa log jika terjadi error

```powershell
docker compose ps -a
docker compose logs --tail=100 backend
docker compose logs --tail=100 ai-recommender
docker compose logs --tail=100 ai-bulkorder
docker compose logs --tail=100 database
```

Restart service setelah mengubah `.env`:

```powershell
docker compose up -d --force-recreate backend ai-recommender ai-bulkorder
```

## F. Menghentikan aplikasi

```powershell
docker compose down
```

Perintah tersebut mempertahankan data database dalam volume Docker. Jangan gunakan `docker compose down -v` kecuali memang ingin menghapus seluruh data database.

## Catatan
- Jangan membuka endpoint POST dengan mengetik URL di address bar browser; browser mengirim GET. Gunakan Postman atau tombol Try it out di Swagger.
- `GET /api/admin/login` tidak tersedia; login harus POST.
- `GET /api/ai/recommend` tidak tersedia; rekomendasi harus POST ke `/api/ai/recommend` di backend, atau `/api/recommend-variant` langsung di FastAPI.
- Port host FastAPI dibatasi ke localhost; backend di Docker berkomunikasi melalui nama service internal.
- `.env` tidak disertakan dalam ZIP. Buat sendiri mengikuti contoh. Jangan commit `.env` ke Git.
- Sebelum memakai data transaksi nyata, uji harga dan katalog AI terhadap data produk PostgreSQL.
