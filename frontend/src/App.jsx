// Root aplikasi: memilih sisi pelanggan (user) atau dashboard admin berdasarkan rute.
import { lazy, Suspense, useEffect } from 'react';
import { ROUTES } from '@/config/routes';
import { useRoute } from '@/router/router';
import { Toaster } from '@/components/Toaster';
import UserApp from '@/user/UserApp';
import { initializePublicData, refreshPublicBoothData, restoreAdminSession, useStore } from '@/store';

// Kode & CSS admin dipisah ke chunk sendiri, jadi pelanggan tidak ikut mengunduhnya.
const AdminApp = lazy(() => import('@/admin/AdminApp'));

export default function App() {
  const path = useRoute();
  const { apiError } = useStore();
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  useEffect(() => {
    initializePublicData();
    restoreAdminSession();

    // Sinkronkan jadwal stan dari database agar perubahan admin tampil di halaman pelanggan,
    // termasuk pada perangkat/browser yang berbeda.
    const refresh = () => refreshPublicBoothData();
    const interval = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const isAdmin = path === ROUTES.admin || path.startsWith(ROUTES.admin + '/');

  return (
    <>
      {apiError && <div role="alert" style={{ position: 'sticky', top: 0, zIndex: 9999, padding: '10px 16px', background: '#fff0d1', color: '#754500', textAlign: 'center', fontSize: 13 }}>
        Backend belum terhubung: {apiError} — periksa backend dan `VITE_API_URL`.
      </div>}
      {isAdmin
        ? <Suspense fallback={null}><AdminApp path={path} /></Suspense>
        : <UserApp path={path} />}
      <Toaster />
    </>
  );
}
