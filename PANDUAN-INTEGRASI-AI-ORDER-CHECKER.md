# Integrasi Just Friends + Capstone AI Order Checker

## Yang digabungkan
- Frontend, backend Express, PostgreSQL, autentikasi JWT dan fitur Just Friends tetap berasal dari `Just-Friends-AI-FULLSTACK`.
- Algoritma pendeteksi duplikasi dari `Capstone-Just-Friends-main/ai-order-checker/order_checker.py` dipindahkan ke `ai-services/ai-order-checker`.
- Dashboard Admin > Deteksi Pesanan Ganda memiliki tombol **Jalankan Deteksi AI**.
- Backend mengambil riwayat pesanan aktif dari PostgreSQL, mengirim data ke FastAPI internal, lalu menampilkan skor, alasan, dan pesanan terkait.
- Hasil AI hanya penanda untuk pemeriksaan admin. Tidak ada pesanan yang dihapus/dibatalkan otomatis.

## Keamanan secret
Jangan commit `.env` dan jangan meletakkan secret di `frontend/.env`.

### Windows PowerShell: buat JWT_SECRET
Pastikan Node.js sudah terpasang, lalu jalankan:
```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Salin hasil acak yang muncul ke `backend/.env`:
```env
JWT_SECRET=PASTE_HASIL_RANDOM_DI_SINI
JWT_EXPIRES_IN=8h
```

### Buat API_INTERNAL_KEY
Jalankan lagi perintah Node.js yang sama satu kali lagi untuk menghasilkan nilai BARU (jangan gunakan ulang JWT_SECRET), lalu:
- isi `AI_INTERNAL_API_KEY=...` di `.env` root
- isi `AI_INTERNAL_API_KEY=...` di `backend/.env` dengan nilai yang SAMA persis.
Docker Compose meneruskan key yang sama ke layanan FastAPI sebagai `INTERNAL_API_KEY`.
Jangan gunakan nilai contoh atau mengirim secret ke orang lain.

### Database dan akun admin
- Isi `DB_PASSWORD` pada `.env` root dengan password PostgreSQL.
- Isi `PGPASSWORD` pada `backend/.env` dengan password database yang sama untuk mode lokal.
- Isi `ADMIN_USERNAME` dan `ADMIN_PASSWORD` pada `backend/.env`. Password admin minimal 10 karakter.
- Akun admin dibuat/diperbarui dengan bcrypt melalui `npm run admin:create`; password tidak disimpan sebagai teks biasa.

## Menjalankan dengan Docker (disarankan)
1. Pastikan Docker Desktop berjalan.
2. Dari root proyek, edit `.env` dan `backend/.env` seperti petunjuk di atas.
3. Jalankan:
```powershell
docker compose config
docker compose build
docker compose up -d
docker compose ps
```
4. Buat admin:
```powershell
docker compose exec backend npm run admin:create
```
5. Buka `http://localhost:5173/#/admin`, login dengan `ADMIN_USERNAME` dan `ADMIN_PASSWORD`.
6. Cek `http://localhost:5000/api/health`.
7. Di dashboard Admin buka menu Deteksi Pesanan Ganda, klik **Jalankan Deteksi AI**.

## Menjalankan tanpa Docker (mode lokal)
- Jalankan PostgreSQL dan siapkan database `justfriends` sesuai `database/schema.sql` dan `database/seed.sql`.
- Di `backend/.env`, set `PGHOST=localhost`, `PGPASSWORD`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `AI_INTERNAL_API_KEY`.
- Terminal 1:
```powershell
cd ai-services/ai-order-checker
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:INTERNAL_API_KEY="ISI_SAMA_DENGAN_BACKEND_ENV"
python -m uvicorn api:app --reload --port 8003
```
- Terminal 2:
```powershell
cd backend
npm install
npm run admin:create
npm run dev
```
- Terminal 3:
```powershell
cd frontend
npm install
npm run dev
```
Buka `http://localhost:5173/#/admin`.

## Pengujian
### 1. Health check AI
```powershell
Invoke-RestMethod http://localhost:8003/health
```
Harus mengembalikan `status=ok`.

### 2. Uji API AI internal (PowerShell)
```powershell
$headers = @{ "X-API-Key" = "ISI_DENGAN_AI_INTERNAL_API_KEY" }
$body = @(
  @{ id="TEST-001"; name="Ayu"; phone="081234567890"; created_at="2026-12-17T10:00:00"; items=@{ mangga=2; melon=1 } },
  @{ id="TEST-002"; name="Ayu"; phone="081234567890"; created_at="2026-12-17T10:10:00"; items=@{ mangga=2; melon=1 } }
) | ConvertTo-Json -Depth 8
Invoke-RestMethod -Method Post -Uri http://localhost:8003/api/check-orders -Headers $headers -ContentType "application/json" -Body $body
```
Data contoh di atas seharusnya menghasilkan indikasi pesanan ganda karena nomor, nama, item sama dan waktunya berdekatan. Tanpa key yang benar, API harus menolak dengan HTTP 401.

### 3. Uji login dan dashboard
- Login admin melalui halaman `/admin`.
- Pastikan token berhasil diterima dan halaman admin terbuka.
- Klik tombol **Jalankan Deteksi AI**.
- Pastikan ringkasan jumlah pesanan yang dianalisis, daftar indikasi ganda, skor dan alasan muncul.
- Coba tanpa login: endpoint `GET /api/admin/orders/duplicates` dan `POST /api/admin/orders/duplicates/analyze-ai` harus mengembalikan HTTP 401.

### 4. Pengujian algoritma
Jalankan dari folder `ai-services/ai-order-checker`:
```powershell
pip install pytest
pytest -q
```
Paket gabungan menyertakan tes algoritma dan API. Hasil verifikasi saat paket disiapkan: **23 tes lulus**. Jalankan ulang tes setelah instalasi atau perubahan kode. Jangan menilai keberhasilan hanya dari status HTTP 200; verifikasi alasan dan data pesanan yang ditandai.

## Catatan algoritma
Ambang dan parameter mengikuti kode sumber Capstone: jendela waktu 30 menit, threshold skor 0,70, bobot nomor telepon 0,40, nama 0,20, kemiripan item 0,40. Angka ini merupakan parameter/asumsi dan hasil tuning yang didokumentasikan di kode sumber, sehingga perlu dievaluasi lagi dengan data transaksi nyata. Data pribadi diproses di layanan internal; tidak dikirim ke Gemini/LLM.
