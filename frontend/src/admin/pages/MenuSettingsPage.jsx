// Menu & Info: harga, ketersediaan, dan informasi pre-order.
import { setState, useMenu, useStore, saveProduct, saveStoreSettings } from '@/store';
import { toast } from '@/components/Toaster';

export default function MenuSettingsPage() {
  const { info, notify } = useStore();
  const menu = useMenu();
  const setOv = (id, patch) => setState(s => ({ overrides: { ...s.overrides, [id]: { ...(s.overrides[id] || {}), ...patch } } }));
  const persistProduct = async p => { try { await saveProduct(p.id, { price: p.price, available: p.available }); toast(`Menu ${p.name} disimpan`); } catch (e) { toast(e.message || 'Gagal menyimpan menu'); } };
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
                <td data-l="Harga"><input className="numIn" type="number" min="0" step="500" value={p.price} onChange={e => setOv(p.id, { price: Math.max(0, +e.target.value) })} onBlur={() => persistProduct(p)} aria-label={`Harga ${p.name}`} /></td>
                <td data-l="Tersedia"><label className="switch"><input type="checkbox" checked={p.available} onChange={async e => { const value=e.target.checked; setOv(p.id, { available: value }); try { await saveProduct(p.id, { available: value }); toast(`Ketersediaan ${p.name} diperbarui`); } catch(err) { toast(err.message || "Gagal menyimpan ketersediaan"); } }} /><span /></label></td>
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
        <button className="btn btn-green" onClick={async () => { try { await saveStoreSettings(info); toast('Informasi pre-order disimpan ke database'); } catch(e) { toast(e.message || 'Gagal menyimpan informasi'); } }}>Simpan informasi</button>
      </div>

    </>
  );
}
