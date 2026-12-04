// Rekomendasi varian berdasarkan rasa + pencarian.
import { useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { TASTES } from '@/data/products';
import { recommend } from '@/lib/recommend';
import { navigate } from '@/router/router';
import { useMenu, useCart } from '@/store';
import { ProductCard } from '@/user/components/ProductCard';

export default function MenuPage() {
  const menu = useMenu();
  const { count } = useCart();
  const [q, setQ] = useState('');
  const [tastes, setTastes] = useState([]);
  const toggle = t => setTastes(a => (a.includes(t) ? a.filter(x => x !== t) : [...a, t]));
  const results = recommend(menu, tastes, q);
  return (
    <main className="section pageTop menuPage">
      <div className="wrap">
        <div className="pageHead">
          <span className="pillTag">Rekomendasi rasa</span>
          <h1><span className="jeruk">Cari Jus yang</span><br />Pas Buat Kamu!</h1>
          <p>Pilih rasa yang kamu suka, kami bantu temukan varian Just Friends yang paling cocok.</p>
        </div>

        <div className="finder">
          <label className="searchBox">
            <span>Cari berdasarkan rasa</span>
            <span className="search">
              <Search size={18} />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari rasa, contoh: creamy, manis, segar…" aria-label="Cari menu" />
              {q && <button type="button" onClick={() => setQ('')} aria-label="Hapus pencarian"><X size={16} /></button>}
            </span>
          </label>
          <div>
            <p className="finderLabel">Pilih preferensi rasa</p>
            <div className="chips tasteChips" role="group" aria-label="Preferensi rasa">
              {TASTES.map(t => <button key={t} type="button" className={tastes.includes(t) ? 'on' : ''} aria-pressed={tastes.includes(t)} onClick={() => toggle(t)}>{t}</button>)}
              {(tastes.length > 0 || q) && <button type="button" className="chipClear" onClick={() => { setTastes([]); setQ(''); }}>Reset</button>}
            </div>
          </div>
        </div>

        <div className="resultHead2">
          <h2>Varian &amp; Rekomendasi</h2>
          <p>{results.length} varian{tastes.length ? ' sesuai pilihanmu, diurutkan dari yang paling cocok' : ' dengan karakter rasa yang cocok untuk pilihanmu'}.</p>
        </div>
        {results.length ? (
          <div className="grid3">{results.map(r => <ProductCard key={r.p.id} p={r.p} match={r.match} variant="menu" />)}</div>
        ) : (
          <div className="empty"><b>Belum ada varian yang cocok.</b><p>Coba kurangi pilihan rasa atau ganti kata pencarian.</p><button type="button" className="btn btn-secondary btn-sm" onClick={() => { setTastes([]); setQ(''); }}>Tampilkan semua varian</button></div>
        )}

        <div className="center">
          <button className="btn btn-accent" onClick={() => navigate(ROUTES.order)}>{count ? `Lanjut pesan (${count} botol)` : 'Mulai pesan'} <ArrowRight size={16} /></button>
        </div>
      </div>
    </main>
  );
}
