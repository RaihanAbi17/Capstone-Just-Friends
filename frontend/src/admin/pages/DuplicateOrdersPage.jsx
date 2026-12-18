// Daftar potensi pesanan ganda berdasarkan nomor WhatsApp yang sama.
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Search, ChevronDown } from 'lucide-react';
import { money, fmtDateTime, sumBottles } from '@/lib/format';
import { normPhone } from '@/lib/phone';
import { api } from '@/lib/api';
import { useMenu } from '@/store';
import { StatusPill } from '../components/StatusPill';

export default function DuplicateOrdersPage({ orders }) {
  const menu = useMenu();
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [serverGroups, setServerGroups] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    let active = true;
    api('/admin/orders/duplicates')
      .then(data => { if (active) setServerGroups(data.groups || []); })
      .catch(error => console.error('Gagal mengambil deteksi pesanan ganda:', error.message));
    return () => { active = false; };
  }, []);

  async function runAiAnalysis() {
    setAiLoading(true);
    setAiError('');
    try {
      const result = await api('/admin/orders/duplicates/analyze-ai', { method: 'POST' });
      setAiResult(result);
    } catch (error) {
      setAiError(error.message || 'Analisis AI gagal dijalankan.');
    } finally {
      setAiLoading(false);
    }
  }

  const localGroups = useMemo(() => {
    const byPhone = new Map();
    orders.filter(o => o.status !== 'Dibatalkan' && normPhone(o.phone)).forEach(o => {
      const phone = normPhone(o.phone);
      if (!byPhone.has(phone)) byPhone.set(phone, []);
      byPhone.get(phone).push(o);
    });
    return [...byPhone.entries()]
      .filter(([, list]) => list.length >= 2)
      .map(([phone, list]) => ({
        phone,
        orders: list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
        total: list.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
        bottles: list.reduce((sum, o) => sum + sumBottles(o.items), 0)
      }))
      .sort((a, b) => new Date(b.orders[0].createdAt) - new Date(a.orders[0].createdAt));
  }, [orders]);
  const groups = serverGroups ?? localGroups;

  const filtered = groups.filter(g =>
    (g.phone + g.orders.map(o => `${o.name} ${o.id}`).join(' ')).toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <p className="muted">Pesanan dengan nomor WhatsApp yang sama lebih dari satu kali ditampilkan sebagai potensi pesanan ganda. Ini hanya penanda untuk diperiksa admin; pesanan tidak dihapus atau digabung otomatis.</p>
      <div className="toolbar">
        <button className="btn btn-primary btn-sm" onClick={runAiAnalysis} disabled={aiLoading}>
          {aiLoading ? 'AI sedang menganalisis…' : 'Jalankan Deteksi AI'}
        </button>
        {aiResult && <span className="muted">Dianalisis: {aiResult.analyzedOrders} pesanan · Engine: Capstone AI Order Checker</span>}
      </div>
      {aiError && <div className="card panel" role="alert">{aiError}</div>}
      {aiResult && <section className="card panel">
        <h3>Hasil Analisis AI</h3>
        <p className="muted">{aiResult.catatan}</p>
        <div className="stats dupStats">
          <div className="stat"><small>Potensi pesanan ganda</small><b>{aiResult.ganda?.length || 0}</b></div>
          <div className="stat"><small>Jumlah tidak wajar</small><b>{aiResult.tidak_wajar?.length || 0}</b></div>
        </div>
        <h4>Pesanan yang terindikasi ganda</h4>
        {aiResult.ganda?.length ? aiResult.ganda.map(flag => <div className="duplicateOrder" key={`${flag.order_id}-${flag.terkait}`}>
          <div><b>Pesanan #{flag.order_id}</b><small>Dibandingkan dengan #{flag.terkait}</small></div>
          <div><b>Skor: {Math.round(flag.skor * 100)}% · {flag.tingkat}</b><small>{flag.alasan?.join(' · ')}</small></div>
        </div>) : <p className="muted">Tidak ada pesanan ganda yang melewati ambang deteksi.</p>}
        <h4>Jumlah pesanan tidak wajar</h4>
        {aiResult.tidak_wajar?.length ? aiResult.tidak_wajar.map(flag => <div className="duplicateOrder" key={`${flag.order_id}-${flag.jenis}`}>
          <div><b>Pesanan #{flag.order_id}</b></div>
          <div><b>Skor: {Math.round(flag.skor * 100)}% · {flag.tingkat}</b><small>{flag.alasan?.join(' · ')}</small></div>
        </div>) : <p className="muted">Tidak ada jumlah pesanan tidak wajar yang terdeteksi.</p>}
      </section>}
      <div className="stats dupStats">
        <div className="stat"><small>Grup berpotensi ganda</small><b>{groups.length}</b><span>Nomor WhatsApp berulang</span></div>
        <div className="stat"><small>Total pesanan dalam grup</small><b>{groups.reduce((n, g) => n + g.orders.length, 0)}</b><span>Pesanan aktif</span></div>
        <div className="stat"><small>Jumlah botol</small><b>{groups.reduce((n, g) => n + g.bottles, 0)}</b><span>Dalam grup terdeteksi</span></div>
        <div className="stat"><small>Nilai pesanan</small><b>{money(groups.reduce((n, g) => n + g.total, 0))}</b><span>Akumulasi grup</span></div>
      </div>
      <div className="toolbar">
        <label className="search"><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama, ID, atau nomor WhatsApp…" aria-label="Cari pesanan ganda" /></label>
      </div>
      {filtered.map(group => (
        <section className="card duplicateGroup" key={group.phone}>
          <div className="duplicateHead">
            <div><span className="flagBadge"><AlertTriangle size={12} /> Potensi ganda</span><h3>{group.orders[0].name || 'Pelanggan'}</h3><p className="muted">{group.phone}</p></div>
            <div className="duplicateMetrics"><b>{group.orders.length} pesanan</b><b>{money(group.total)}</b></div>
            <button className="iconBtn" onClick={() => setExpanded(expanded === group.phone ? null : group.phone)} aria-expanded={expanded === group.phone} aria-label="Lihat pesanan dalam grup"><ChevronDown size={18} style={{ transform: expanded === group.phone ? 'rotate(180deg)' : 'none' }} /></button>
          </div>
          {expanded === group.phone && <div className="duplicateOrders">
            {group.orders.map(o => <div className="duplicateOrder" key={o.id}>
              <div><b>{o.id}</b><small>{fmtDateTime(o.createdAt)}</small></div>
              <div>{Object.entries(o.items || {}).filter(([, n]) => Number(n) > 0).map(([id, n]) => <span className="pill" key={id}>{n}× {menu.find(p => p.id === id)?.name || id}</span>)}</div>
              <b>{money(o.total)}</b><StatusPill s={o.status} />
            </div>)}
          </div>}
        </section>
      ))}
      {!filtered.length && <div className="card panel center muted">{groups.length ? 'Tidak ada grup yang cocok dengan pencarian.' : 'Belum ada potensi pesanan ganda berdasarkan nomor WhatsApp.'}</div>}
    </>
  );
}
