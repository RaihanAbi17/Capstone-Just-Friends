# Troubleshooting login admin Just Friends

## Local development (recommended)

1. Run PostgreSQL and confirm `backend/.env` contains the correct `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, and `PGPASSWORD`.
2. In a terminal at `backend`, run `npm install`, then `npm run admin:create`, then `npm run dev`.
3. In another terminal at `frontend`, run `npm install`, then `npm run dev`.
4. Open `http://localhost:5173/#/admin`. The frontend calls `/api` through Vite's proxy to `http://localhost:5000`, so local browser CORS configuration does not block login.
5. Check `http://localhost:5000/api/health`. It should return `status: success` and `database: connected`.

## Set/reset the admin credentials

Edit `backend/.env`:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=choose-a-password-at-least-10-characters
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
```

Then from the `backend` folder run:

```powershell
npm run admin:create
```

This inserts or updates the admin row in `admin_users` using a bcrypt password hash. It does not change the PostgreSQL database user's password. Restart the backend after changing `.env`.

## If login still fails

- `Cannot connect` / network error: make sure the backend is running on port 5000 and the frontend is started by Vite on port 5173. Stop duplicate old servers and restart both.
- `401 Username atau password salah`: run `npm run admin:create` again and use the exact `ADMIN_USERNAME` / `ADMIN_PASSWORD` from `backend/.env`.
- `429 Too many attempts`: wait 15 minutes, then retry once. The login limiter is intentionally enabled.
- `/api` returning `Endpoint tidak ditemukan`: this build adds a base `/api` info endpoint; the important health check is `/api/health`.
- Database error: test `/api/health`; check PostgreSQL credentials in `backend/.env`.

Never put admin credentials or PostgreSQL passwords in `frontend/.env` or any `VITE_*` variable.
