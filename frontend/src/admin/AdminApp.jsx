// Aplikasi dashboard admin (#/admin/*). Dimuat terpisah (lazy) dari sisi pelanggan.
import { useMemo } from 'react';
import { ADMIN_TABS, ADMIN_DEFAULT_TAB } from '@/config/routes';
import { detectFlags } from '@/lib/orderFlags';
import { useStore } from '@/store';
import AdminLayout from './layout/AdminLayout';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import OrdersPage from './pages/OrdersPage';
import DuplicateOrdersPage from './pages/DuplicateOrdersPage';
import MonthlyPage from './pages/MonthlyPage';
import BoothAdminPage from './pages/BoothAdminPage';
import MenuSettingsPage from './pages/MenuSettingsPage';
import './styles/admin.css';

export default function AdminApp({ path }) {
  const { admin } = useStore();
  if (!admin) return <LoginPage />;
  const seg = path.split('/')[2];
  return <Dashboard tab={ADMIN_TABS.includes(seg) ? seg : ADMIN_DEFAULT_TAB} />;
}

function Dashboard({ tab }) {
  const { orders, dismissed } = useStore();
  const flags = useMemo(() => detectFlags(orders, dismissed), [orders, dismissed]);
  return (
    <AdminLayout tab={tab} flagCount={Object.keys(flags).length}>
      {tab === 'ringkasan' && <OverviewPage orders={orders} flags={flags} />}
      {tab === 'pesanan' && <OrdersPage orders={orders} flags={flags} />}
      {tab === 'ganda' && <DuplicateOrdersPage orders={orders} />}
      {tab === 'bulanan' && <MonthlyPage orders={orders} />}
      {tab === 'stan' && <BoothAdminPage />}
      {tab === 'menu' && <MenuSettingsPage />}
    </AdminLayout>
  );
}
