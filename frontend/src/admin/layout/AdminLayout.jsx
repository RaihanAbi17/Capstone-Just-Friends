// Kerangka dashboard admin: sidebar + area konten.
import { LogOut } from 'lucide-react';
import { ROUTES, adminPath } from '@/config/routes';
import { Link, navigate } from '@/router/router';
import { logoutAdmin, useStore } from '@/store';
import { TextLogo } from '@/components/Logo';
import { TABS } from './adminTabs';

export default function AdminLayout({ tab, flagCount, children }) {
  const { booth } = useStore();
  const title = TABS.find(t => t.id === tab)?.label;
  const logout = async () => { await logoutAdmin(); navigate(ROUTES.home); };
  return (
    <div className="adminShell">
      <aside className="adminSide">
        <TextLogo />
        <small>ADMIN PANEL</small>
        <nav>
          {TABS.map(({ id, label, icon: Icon }) => (
            <Link key={id} to={adminPath(id)} className={tab === id ? 'on' : ''}><Icon size={18} /> {label}
              {id === 'stan' && booth.open && <i className="liveDot" />}
              {id === 'pesanan' && flagCount > 0 && <i className="dot">{flagCount}</i>}
            </Link>
          ))}
        </nav>
        <button className="logout" onClick={logout}><LogOut size={16} /> Keluar</button>
      </aside>
      <main className="adminMain">
        <small className="crumb">JUST FRIENDS / ADMIN</small>
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  );
}
