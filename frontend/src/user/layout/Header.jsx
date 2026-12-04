import { useEffect, useState } from 'react';
import { ShoppingBag, Menu as MenuIcon, X } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { Link, navigate, goSection } from '@/router/router';
import { useCart, useStore } from '@/store';
import { Logo } from '@/components/Logo';

// [label, aksi saat diklik, rute yang membuat tombol ini aktif]
const NAV = [
  ['Beranda', () => navigate(ROUTES.home), ROUTES.home],
  ['Menu', () => goSection('menu-section'), ROUTES.menu],
  ['Bulk Order', () => goSection('bulk-section'), ROUTES.bulk],
  ['Lokasi Stan', () => navigate(ROUTES.booth), ROUTES.booth],
  ['Cara Pesan', () => goSection('steps'), null],
  ['Fun Fact', () => goSection('fun'), null]
];

const navFor = path => NAV.find(([, , p]) => p === path)?.[0];

export function Header({ path }) {
  const [open, setOpen] = useState(false);
  const [activeNav, setActiveNav] = useState(() => navFor(path) || 'Beranda');
  const { booth } = useStore();
  const { count } = useCart();
  useEffect(() => {
    setOpen(false);
    // Halaman seperti Order/Konfirmasi tidak ada di navigasi, jadi tidak ada tombol yang aktif.
    setActiveNav(navFor(path) || null);
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <header className="header">
      <div className="wrap headerIn">
        <Link to={ROUTES.home} className="logo" aria-label="Just Friends, beranda"><Logo /></Link>
        <nav className="nav" aria-label="Navigasi utama">
          {NAV.map(([label, fn, p]) => (
            <button key={label} className={activeNav === label ? 'active' : ''} aria-current={activeNav === label ? 'page' : undefined} onClick={() => { setActiveNav(label); fn(); }}>{label}{p === ROUTES.booth && booth.open && <i className="liveDot" aria-label="sedang buka" />}</button>
          ))}
        </nav>
        <div className="headerActions">
          <button className="iconBtn cartBtn" onClick={() => navigate(ROUTES.order)} aria-label={`Keranjang, ${count} botol`}>
            <ShoppingBag size={20} />{count > 0 && <i>{count}</i>}
          </button>
          <button className="btn btn-accent hideSm" onClick={() => navigate(ROUTES.order)}>Pesan Sekarang</button>
          <button className="iconBtn menuBtn" onClick={() => setOpen(o => !o)} aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open} aria-controls="mobile-nav">
            {open ? <X size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="mobileNav" id="mobile-nav">
          {NAV.map(([label, fn]) => <button key={label} className={activeNav === label ? 'active' : ''} onClick={() => { setActiveNav(label); fn(); setOpen(false); }}>{label}</button>)}
          <button className="btn btn-accent" onClick={() => navigate(ROUTES.order)}>Pesan Sekarang</button>
        </div>
      )}
    </header>
  );
}
