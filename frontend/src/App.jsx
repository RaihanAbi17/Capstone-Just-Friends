// Root aplikasi: memilih sisi pelanggan (user) atau dashboard admin berdasarkan rute.
import { lazy, Suspense, useEffect } from 'react';
import { ROUTES } from '@/config/routes';
import { useRoute } from '@/router/router';
import { Toaster } from '@/components/Toaster';
import UserApp from '@/user/UserApp';

// Kode & CSS admin dipisah ke chunk sendiri, jadi pelanggan tidak ikut mengunduhnya.
const AdminApp = lazy(() => import('@/admin/AdminApp'));

export default function App() {
  const path = useRoute();
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  const isAdmin = path === ROUTES.admin || path.startsWith(ROUTES.admin + '/');

  return (
    <>
      {isAdmin
        ? <Suspense fallback={null}><AdminApp path={path} /></Suspense>
        : <UserApp path={path} />}
      <Toaster />
    </>
  );
}
