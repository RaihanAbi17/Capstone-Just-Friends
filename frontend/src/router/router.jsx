// Hash router minimal: #/menu, #/order, #/admin/pesanan, dst.
import { useEffect, useState } from 'react';
import { ROUTES } from '@/config/routes';

const readPath = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];

export function useRoute() {
  const [path, setPath] = useState(readPath);
  useEffect(() => {
    const f = () => setPath(readPath());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return path;
}

export const navigate = p => { location.hash = p; };

// Gulir ke section di beranda; pindah ke beranda dulu bila sedang di halaman lain.
export function goSection(id) {
  const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (location.hash.replace(/^#/, '') === '' || location.hash === '#' + ROUTES.home) scroll();
  else { navigate(ROUTES.home); setTimeout(scroll, 120); }
}

export const Link = ({ to, children, ...rest }) => <a href={'#' + to} {...rest}>{children}</a>;
