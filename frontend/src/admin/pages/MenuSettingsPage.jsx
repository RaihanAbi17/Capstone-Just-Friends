// Menu & Info: harga, ketersediaan, dan informasi pre-order.
import { Trash2 } from 'lucide-react';
import { setState, useMenu, useStore } from '@/store';
import { toast } from '@/components/Toaster';

export default function MenuSettingsPage() {
  const { info, notify } = useStore();
  const menu = useMenu();
  const setOv = (id, patch) => setState(s => ({ overrides: { ...s.overrides, [id]: { ...(s.overrides[id] || {}), ...patch } } }));
  const setInfo = (k, v) => setState(s => ({ info: { ...s.info, [k]: v } }));
  return (
    <>
      <p className="muted">Atur ketersediaan dan harga menu, serta informasi pre-order yang tampil di website. Perubahan langsung terlihat di sisi pelanggan.</p>
      <div className="card tableBox">
        <table>
          <thead><tr><th>Varian</th><th>Harga (Rp)</th><th>Tersedia</th><th>Peminat</th></tr></thead>
          <tbody>
            {menu.map(p => (
              <tr key={p.id}>
                <td data-l="Varian"><b>{p.name}</b></td>
                <td data-l="Harga"><input className="numIn" type="number" min="0" step="500" value={p.price} onChange={e => setOv(p.id, { price: Math.max(0, +e.target.value) })} aria-label={`Harga ${p.name}`} /></td>
                <td data-l="Tersedia"><label className="switch"><input type="checkbox" checked={p.available} onChange={e => setOv(p.id, { available: e.target.checked })} /><span /></label></td>
                <td data-l="Peminat">{notify.includes(p.id) ? '1 (perangkat ini)' : '0'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card panel">
        <h3>Informasi pre-order</h3>
        <p className="muted">Kosongkan jika belum ada. Website menampilkan “Segera diinformasikan admin”.</p>
        <label className="fld">Minimum bulk order<input value={info.bulkMin} onChange={e => setInfo('bulkMin', e.target.value)} placeholder="Contoh: 20 botol" /></label>
        <label className="fld">Area pengantaran<input value={info.area} onChange={e => setInfo('area', e.target.value)} placeholder="Contoh: Jakarta Selatan" /></label>
        <label className="fld">Jadwal pre-order<input value={info.schedule} onChange={e => setInfo('schedule', e.target.value)} placeholder="Contoh: buka Senin–Rabu, antar Jumat" /></label>
      </div>
      <button className="btn btn-line" onClick={() => { if (confirm('Kosongkan seluruh riwayat pesanan? Data pesanan asli yang tersimpan akan dihapus.')) { setState({ orders: [], dismissed: [], lastOrderId: null }); toast('Riwayat pesanan dikosongkan'); } }}><Trash2 size={14} /> Kosongkan pesanan</button>
    </>
  );
}
