// Aplikasi sisi pelanggan: header, halaman, footer, dan keranjang mengambang.
import { useEffect } from 'react';
import { ROUTES } from '@/config/routes';
import { Header } from './layout/Header';
import { Footer } from './layout/Footer';
import { CartBar } from './layout/CartBar';
import HomePage from './pages/home/HomePage';
import MenuPage from './pages/MenuPage';
import BulkPage from './pages/BulkPage';
import BoothPage from './pages/BoothPage';
import OrderPage from './pages/order/OrderPage';
import ConfirmPage from './pages/order/ConfirmPage';
import './styles/user.css';

const PAGES = {
  [ROUTES.menu]: MenuPage,
  [ROUTES.bulk]: BulkPage,
  [ROUTES.booth]: BoothPage,
  [ROUTES.order]: OrderPage,
  [ROUTES.confirm]: ConfirmPage
};

// Judul tab browser per halaman.
const TITLES = {
  [ROUTES.menu]: 'Menu & Rekomendasi Rasa',
  [ROUTES.bulk]: 'Asisten Paket AI (Bulk Order)',
  [ROUTES.booth]: 'Lokasi Stan',
  [ROUTES.order]: 'Formulir Pesanan',
  [ROUTES.confirm]: 'Pesanan Tercatat'
};
const BASE_TITLE = document.title;

export default function UserApp({ path }) {
  const Page = PAGES[path] || HomePage; // rute tak dikenal kembali ke beranda
  useEffect(() => { document.title = TITLES[path] ? `${TITLES[path]} | Just Friends` : BASE_TITLE; }, [path]);
  return (
    <>
      <a className="skipLink" href="#konten" onClick={e => { e.preventDefault(); document.getElementById('konten')?.focus(); }}>Lewati ke konten utama</a>
      <Header path={path} />
      <div id="konten" tabIndex={-1} className="pageRoot">
        <Page />
      </div>
      <Footer />
      <CartBar path={path} />
    </>
  );
}
