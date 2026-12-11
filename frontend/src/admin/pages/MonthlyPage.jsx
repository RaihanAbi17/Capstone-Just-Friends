// Rekap bulanan: penjualan per varian dalam diagram batang.
import { useState } from 'react';
import { money } from '@/lib/format';
import { useMenu } from '@/store';
import { Stat } from '../components/Stat';
import { MONTHS, activeOrders } from '../utils/orders';

export default function MonthlyPage({ orders }) {
  const menu = useMenu();
  const now = new Date();
  const [m, setM] = useState(now.getMonth());
  const [y, setY] = useState(now.getFullYear());
  const inMonth = activeOrders(orders).filter(o => { const d = new Date(o.createdAt); return d.getMonth() === m && d.getFullYear() === y; });
  const tally = menu.map(p => ({ p, n: inMonth.reduce((a, o) => a + (o.items[p.id] || 0), 0) })).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...tally.map(t => t.n));
  const bottles = tally.reduce((a, t) => a + t.n, 0);
  return (
    <>
      <p className="muted">Penjualan varian berdasarkan tanggal pesanan masuk.</p>
      <div className="toolbar">
        <label>Periode <select value={m} onChange={e => setM(+e.target.value)}>{MONTHS.map((n, i) => <option value={i} key={n}>{n}</option>)}</select></label>
        <select value={y} onChange={e => setY(+e.target.value)} aria-label="Tahun">{[2026, 2025].map(v => <option key={v}>{v}</option>)}</select>
      </div>
      <div className="stats">
        <Stat label="Pesanan" value={inMonth.length} />
        <Stat label="Botol terjual" value={bottles} />
        <Stat label="Estimasi omzet" value={money(inMonth.reduce((a, o) => a + o.total, 0))} />
        <Stat label="Terlaris" value={bottles ? tally[0].p.name : '—'} />
      </div>
      <div className="card panel">
        <h3>Penjualan varian · {MONTHS[m]} {y}</h3>
        <small className="muted">Jumlah botol terjual</small>
        {bottles === 0 ? <p className="muted center pad">Belum ada pesanan pada periode ini.</p> : (
          <div className="variantChart" role="img" aria-label={`Diagram batang penjualan varian ${MONTHS[m]} ${y}`}>
            <div className="chartSummary">
              <div><strong>{bottles}</strong><span>botol terjual</span></div>
              <div className="chartLegend"><i /> Varian jus</div>
            </div>
            <div className="columnChart">
              {tally.map(({ p, n }, index) => {
                const palette = ['#ffb21d', '#237f43', '#4b9d67', '#75b982', '#e78ca8', '#7e9bd0', '#b18bd0', '#d69b61'];
                const height = n ? Math.max(8, (n / max) * 100) : 3;
                return (
                  <div className={`chartColumn ${n ? 'hasSales' : 'noSales'}`} key={p.id} title={`${p.name}: ${n} botol`}>
                    <b className="columnValue">{n}</b>
                    <div className="columnTrack">
                      <span className="columnFill" style={{ height: `${height}%`, background: palette[index % palette.length] }} />
                    </div>
                    <span className="columnLabel">{p.name}</span>
                  </div>
                );
              })}
            </div>
            <div className="chartFoot"><span>0</span><span>Jumlah botol</span><span>{max} botol</span></div>
          </div>
        )}
      </div>
    </>
  );
}
