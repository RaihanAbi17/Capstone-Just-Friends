// Menu unggulan beranda ("Temukan Rasamu").
import { ROUTES } from '@/config/routes';
import { Link } from '@/router/router';
import { ProductCard } from '@/user/components/ProductCard';

export default function MenuSection({ menu }) {
  const available = menu.filter(p => p.available);
  const mix = available.find(p => p.id === 'mix');
  const featured = [...available.filter(p => p.id !== 'mix').slice(0, 6), ...(mix ? [mix] : [])];
  return (
    <section className="section" id="menu-section">
      <div className="wrap">
        <div className="sectionHead stack">
          <span className="eyebrow">Menu Just Friends</span>
          <h2>Temukan Rasamu</h2>
          <p>Semua jus dibuat dari 100% buah asli. Mau tanpa gula tambahan? Tinggal tulis di catatan pesanan.</p>
        </div>
        <div className="grid3 flavorGrid">{featured.map(p => <ProductCard key={p.id} p={p} />)}</div>
        <div className="center">
          <Link to={ROUTES.menu} className="textLink">Pilih favoritmu, lalu mulai pesan →</Link>
          <p className="fineprint">*Harga mengacu data penjualan pre-order Juni–Juli 2026. Harga final menunggu konfirmasi PIC Just Friends.</p>
        </div>
      </div>
    </section>
  );
}
