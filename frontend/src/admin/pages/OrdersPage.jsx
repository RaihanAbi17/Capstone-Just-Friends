// Rekap pesanan: cari, filter, ubah status, tinjau penanda ganda, dan ekspor Excel.
import { Fragment, useState } from 'react';
import { AlertTriangle, Search, ChevronDown, FileSpreadsheet } from 'lucide-react';
import { STATUSES } from '@/data/defaults';
import { money, fmtDate } from '@/lib/format';
import { updateOrderStatus, dismissOrderFlag, useMenu } from '@/store';
import { toast } from '@/components/Toaster';
import { exportOrdersExcel } from '../utils/exportExcel';

export default function OrdersPage({ orders, flags }) {
  const menu = useMenu();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [variant, setVariant] = useState('');
  const [onlyFlag, setOnlyFlag] = useState(false);
  const [open, setOpen] = useState(null);
  const [page, setPage] = useState(1);
  const PER = 10;
  const rows = [...orders]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .filter(o => (!q || (o.id + o.name + o.phone).toLowerCase().includes(q.toLowerCase())) && (!status || o.status === status) && (!variant || o.items[variant] > 0) && (!onlyFlag || flags[o.id]));
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * PER, cur * PER);
  const setStat = async (id, s) => {
    try { await updateOrderStatus(id, s); toast('Status pesanan diperbarui'); }
    catch (e) { toast(e.message || 'Gagal memperbarui status'); }
  };

  const exportExcel = () => {
    exportOrdersExcel(rows, menu);
    toast('Rekap Excel berhasil diunduh dengan format tabel.');
  };

  return (
    <>
      <p className="muted">Kelola dan pantau pesanan. Penanda ganda/tidak wajar hanya peringatan; tidak ada pesanan yang dihapus otomatis.</p>
      <div className="toolbar">
        <label className="search"><Search size={16} /><input placeholder="Cari ID, nama, atau nomor…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} aria-label="Cari pesanan" /></label>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} aria-label="Filter status"><option value="">Semua status</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
        <select value={variant} onChange={e => { setVariant(e.target.value); setPage(1); }} aria-label="Filter varian"><option value="">Semua varian</option>{menu.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <label className="check"><input type="checkbox" checked={onlyFlag} onChange={e => { setOnlyFlag(e.target.checked); setPage(1); }} /> Perlu ditinjau</label>
        <button className="btn btn-green btn-sm" onClick={exportExcel}><FileSpreadsheet size={14} /> Ekspor Excel</button>
      </div>
      <div className="card tableBox">
        <table>
          <thead><tr><th>ID</th><th>Pelanggan</th><th>Masuk</th><th>Pesanan</th><th>Total</th><th>Status</th><th /></tr></thead>
          <tbody>
            {shown.map(o => (
              <Fragment key={o.id}>
                <tr className={flags[o.id] ? 'flagged' : ''}>
                  <td data-l="ID"><b>{o.id}</b></td>
                  <td data-l="Pelanggan">{o.name}{flags[o.id] && <span className="flagBadge" title={flags[o.id].map(f => f.text).join('\n')}><AlertTriangle size={12} /> Tinjau</span>}</td>
                  <td data-l="Masuk">{fmtDate(o.createdAt)}</td>
                  <td data-l="Pesanan">{Object.entries(o.items).map(([id, n]) => <span className="pill" key={id}>{n}× {menu.find(p => p.id === id)?.name}</span>)}</td>
                  <td data-l="Total">{money(o.total)}</td>
                  <td data-l="Status"><select className={`stSel st-${o.status}`} value={o.status} onChange={e => setStat(o.id, e.target.value)} aria-label={`Status ${o.id}`}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></td>
                  <td><button className="iconBtn" onClick={() => setOpen(open === o.id ? null : o.id)} aria-label="Detail" aria-expanded={open === o.id}><ChevronDown size={16} style={{ transform: open === o.id ? 'rotate(180deg)' : 'none' }} /></button></td>
                </tr>
                {open === o.id && (
                  <tr className="detail"><td colSpan="7">
                    <div className="detailGrid">
                      <div><small>Nomor WhatsApp</small><b>{o.phone}</b></div>
                      <div><small>Tanggal pesanan</small><b>{o.date}</b></div>
                      <div><small>Peruntukan</small><b>{o.purpose}</b></div>
                      <div><small>Lokasi</small><b>{o.location}</b></div>
                      <div><small>Catatan</small><b>{o.note || '—'}</b></div>
                      <div><small>Sumber</small><b>Formulir website</b></div>
                    </div>
                    {flags[o.id] && (
                      <div className="alertBox"><AlertTriangle size={16} /><div>{flags[o.id].map(f => <div key={f.text}>{f.text}</div>)}
                        <button className="linkBtn" onClick={async () => { try { await dismissOrderFlag(o.id); toast('Ditandai aman'); } catch (e) { toast(e.message || 'Gagal menandai aman'); } }}>Tandai aman</button></div></div>
                    )}
                  </td></tr>
                )}
              </Fragment>
            ))}
            {!shown.length && <tr><td colSpan="7" className="muted center">Tidak ada pesanan yang cocok.</td></tr>}
          </tbody>
        </table>
        <div className="tableFoot"><span>Menampilkan {shown.length} dari {rows.length} pesanan</span>
          <span className="pager"><button disabled={cur <= 1} onClick={() => setPage(cur - 1)}>‹</button> {cur}/{pages} <button disabled={cur >= pages} onClick={() => setPage(cur + 1)}>›</button></span></div>
      </div>
    </>
  );
}
