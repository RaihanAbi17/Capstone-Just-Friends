import { Plus, Minus } from 'lucide-react';
import { money } from '@/lib/format';
import { addQty, useCart } from '@/store';
import { toast } from '@/components/Toaster';
import { ProductImage } from './ProductImage';
import { NotifyButton } from './NotifyButton';

/* ---------- tombol tambah / stepper mini di kartu produk ---------- */
function CardAction({ p, dark }) {
  const { cart } = useCart();
  const n = cart[p.id] || 0;
  if (!p.available) return <NotifyButton p={p} compact />;
  if (n > 0) return (
    <div className={`miniStep ${dark ? 'dark' : ''}`} aria-label={`Jumlah ${p.name}`}>
      <button type="button" onClick={() => addQty(p.id, -1)} aria-label={`Kurangi ${p.name}`}><Minus size={16} /></button>
      <b>{n}</b>
      <button type="button" onClick={() => addQty(p.id, 1)} aria-label={`Tambah ${p.name}`}><Plus size={16} /></button>
    </div>
  );
  const add = () => { addQty(p.id, 1); toast(`${p.name} ditambahkan`); };
  return dark
    ? <button type="button" className="btn btn-dark btn-sm" onClick={add}><Plus size={14} /> Tambah</button>
    : <button type="button" className="addBtn" onClick={add} aria-label={`Tambah ${p.name}`}><Plus size={22} strokeWidth={3} /></button>;
}

/* ---------- kartu produk ----------
   variant "flavor": kartu menu beranda (Figma: Flavor Card)
   variant "menu": kartu halaman rekomendasi (Figma: rekomendasi varian) */
export function ProductCard({ p, match, variant = 'flavor' }) {
  const off = !p.available;
  const photo = (
    <div className="pcPhoto">
      <ProductImage p={p} />
      {p.badge && <span className={`pcBadge ${off ? 'soon' : ''}`}>{off ? 'Segera hadir' : p.badge}</span>}
      {match != null && <span className="pcMatch">{match}% cocok</span>}
      {variant === 'flavor' && <span className="pcPrice">{money(p.price)}</span>}
    </div>
  );
  if (variant === 'menu') return (
    <article className={`menuCard ${off ? 'is-off' : ''}`}>
      {photo}
      <div className="menuCardBody">
        <h3>{p.name}</h3>
        <p>{p.desc}</p>
        <div className="menuCardFoot">
          <span className="pricePill">{money(p.price)}</span>
          <CardAction p={p} dark />
        </div>
      </div>
    </article>
  );
  return (
    <article className={`flavorCard ${off ? 'is-off' : ''}`}>
      {photo}
      <div className="flavorTitle"><h3>{p.name}</h3><CardAction p={p} /></div>
      <p>{off ? 'Belum tersedia. ' : ''}{p.desc}</p>
    </article>
  );
}
