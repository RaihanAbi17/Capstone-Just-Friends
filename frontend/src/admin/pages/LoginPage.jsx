// Login admin diverifikasi oleh backend dan menggunakan token JWT.
import { useState } from 'react';
import { ROUTES, adminPath, ADMIN_DEFAULT_TAB } from '@/config/routes';
import { Link, navigate } from '@/router/router';
import { loginAdmin } from '@/store';
import { TextLogo } from '@/components/Logo';

export default function LoginPage() {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await loginAdmin(u.trim(), p); navigate(adminPath(ADMIN_DEFAULT_TAB)); }
    catch (error) { setErr(error.message || 'Login gagal. Periksa backend dan akun admin.'); }
    finally { setBusy(false); }
  };
  return (
    <main className="login">
      <div className="loginBrand">
        <TextLogo />
        <h1>Fresh drinks,<br /><em>friendly moments.</em></h1>
        <p>Dashboard admin untuk memantau pesanan dan penjualan Just Friends.</p>
      </div>
      <div className="loginPanel">
        <form className="card panel loginBox" onSubmit={submit}>
          <span className="eyebrow">Just Friends admin</span>
          <h2>Selamat datang kembali</h2>
          <label className="fld">Username<input value={u} onChange={e => setU(e.target.value)} autoComplete="username" placeholder="Masukkan username" /></label>
          <label className="fld">Password<input type="password" value={p} onChange={e => setP(e.target.value)} autoComplete="current-password" placeholder="Masukkan password" /></label>
          {err && <span className="errMsg">{err}</span>}
          <button className="btn btn-green btn-lg full" disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
          <Link to={ROUTES.home} className="btn btn-ghost-dark full">Kembali ke beranda</Link>
          <small className="disclaimer">Login diverifikasi oleh backend. Gunakan username dan password yang diatur di backend/.env.</small>
        </form>
      </div>
    </main>
  );
}
