// Rekomendasi varian menggunakan layanan AI Gemini melalui backend.
import { useEffect, useMemo, useState } from 'react';
import { Search, X, ArrowRight, Sparkles } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { TASTES } from '@/data/products';
import { api } from '@/lib/api';
import { navigate } from '@/router/router';
import { useMenu, useCart } from '@/store';
import { ProductCard } from '@/user/components/ProductCard';

const DEBOUNCE_MS = 350;

export default function MenuPage() {
  const menu = useMenu();
  const { count } = useCart();
  const [q, setQ] = useState('');
  const [tastes, setTastes] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recommendError, setRecommendError] = useState('');
  const [aiSource, setAiSource] = useState('');
  const toggle = t => setTastes(a => (a.includes(t) ? a.filter(x => x !== t) : [...a, t]));
  const hasPreference = tastes.length > 0 || q.trim().length > 0;
  const menuKey = useMemo(
    () => JSON.stringify(menu.map(product => [product.id, product.price, product.available, product.tags])),
    [menu]
  );

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setRecommendError('');
      try {
        const data = await api('/ai/recommend', {
          method: 'POST',
          body: JSON.stringify({ jumlahOrang: 1, tastes, query: q.trim() }),
        });
        if (!active) return;
        const byId = new Map(menu.map(product => [product.id, product]));
        const recommended = (data.recommendations || [])
          .map(item => {
            const original = byId.get(item.id);
            if (!original || !original.available) return null;
            return {
              p: {
                ...item,
                ...original,
                desc: item.description || original.desc || '',
              },
              match: item.match,
            };
          })
          .filter(Boolean);
        const recommendedIds = new Set(recommended.map(item => item.p.id));
        const remaining = menu
          .filter(product => product.available && !recommendedIds.has(product.id))
          .map(p => ({ p, match: null }));

        // Saat pengguna memilih kategori/mengetik rasa, tampilkan hasil AI saja.
        // Saat belum ada preferensi, seluruh katalog tetap ditampilkan.
        setResults(hasPreference ? recommended : [...recommended, ...remaining]);
        setAiSource(data.ai?.sumber_tag || 'aturan');
      } catch (error) {
        if (!active) return;
        setRecommendError(error.message || 'Rekomendasi belum dapat dimuat.');
        // Fallback lokal hanya jika layanan AI/backend tidak tersedia.
        const normalized = q.trim().toLowerCase();
        const fallback = menu.filter(product => {
          if (!product.available) return false;
          const tags = product.tags || [];
          const text = `${product.name} ${product.desc} ${tags.join(' ')}`.toLowerCase();
          return (!normalized || text.includes(normalized)) &&
            (!tastes.length || tastes.some(taste => tags.some(tag => tag.toLowerCase() === taste.toLowerCase())));
        });
        setResults(fallback.map(p => ({ p, match: null })));
        setAiSource('fallback');
      } finally {
        if (active) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [menuKey, tastes, q, hasPreference]);

  const sourceLabel = aiSource === 'ai'
    ? 'Rekomendasi diproses oleh AI Gemini'
    : aiSource === 'aturan'
      ? 'Pencocokan preferensi otomatis'
      : '';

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
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari rasa, contoh: creamy, manis, segar…" aria-label="Cari menu berdasarkan rasa" />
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
          <p>{hasPreference
            ? `${results.length} rekomendasi yang paling sesuai dengan preferensimu.`
            : `${results.length} varian tersedia di katalog Just Friends.`}</p>
          {sourceLabel && <span className="aiSource"><Sparkles size={14} /> {sourceLabel}</span>}
        </div>
        {recommendError && <p className="muted" role="status">{recommendError}</p>}
        {loading ? <div className="empty">AI sedang mencocokkan preferensi rasa...</div> : results.length ? (
          <div className="grid3">{results.map(r => <ProductCard key={r.p.id} p={r.p} match={r.match} variant="menu" />)}</div>
        ) : (
          <div className="empty"><b>Belum ada varian yang cocok.</b><p>Coba kata rasa lain atau reset preferensi.</p><button type="button" className="btn btn-secondary btn-sm" onClick={() => { setTastes([]); setQ(''); }}>Tampilkan semua varian</button></div>
        )}

        <div className="center">
          <button className="btn btn-accent" onClick={() => navigate(ROUTES.order)}>{count ? `Lanjut pesan (${count} botol)` : 'Mulai pesan'} <ArrowRight size={16} /></button>
        </div>
      </div>
    </main>
  );
}
