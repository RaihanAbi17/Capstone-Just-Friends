// Ringkasan: statistik utama, peringatan, dan pesanan terbaru.
import { AlertTriangle } from 'lucide-react';
import { adminPath } from '@/config/routes';
import { money, fmtDateTime, sumBottles } from '@/lib/format';
import { Link } from '@/router/router';
import { useMenu } from '@/store';
import { Stat } from '../components/Stat';
import { StatusPill } from '../components/StatusPill';
import { activeOrders, topVariant } from '../utils/orders';

export default function OverviewPage({ orders, flags }) {
  const menu = useMenu();
  const act = activeOrders(orders);
  const top = topVariant(orders, menu);
  const recent = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  return (
    <>
      <p className="muted">Ringkasan semua pesanan yang masuk (tidak termasuk yang dibatalkan).</p>
      <div className="stats">
        <Stat label="Total pesanan" value={act.length} hint={`${orders.filter(o => o.status === 'Baru').length} baru`} />
        <Stat label="Botol terjual" value={act.reduce((a, o) => a + sumBottles(o.items), 0)} />
        <Stat label="Estimasi omzet" value={money(act.reduce((a, o) => a + o.total, 0))} />
        <Stat label="Varian terlaris" value={top?.name || '—'} hint={top ? `${top.n} botol` : ''} />
      </div>
      {Object.keys(flags).length > 0 && (
        <div className="alertBox"><AlertTriangle size={18} /> <div><b>{Object.keys(flags).length} pesanan perlu ditinjau.</b> Terindikasi ganda atau jumlah tidak wajar. <Link to={adminPath('pesanan')}>Tinjau sekarang</Link></div></div>
      )}
      <div className="card panel">
        <h3>Pesanan terbaru</h3>
        <ul className="recent">
          {recent.map(o => <li key={o.id}><b>{o.id}</b><span>{o.name}</span><span className="muted">{fmtDateTime(o.createdAt)}</span><span>{money(o.total)}</span><StatusPill s={o.status} /></li>)}
        </ul>
      </div>
    </>
  );
}
