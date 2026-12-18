// Lokasi Stan: umumkan stan yang sedang buka + jadwal stan mendatang.
import { useState } from 'react';
import { MapPin, Crosshair, Trash2 } from 'lucide-react';
import { fmtDate, timeAgo } from '@/lib/format';
import { boothMapUrl } from '@/lib/maps';
import { useStore, saveBooth, addBoothSchedule, deleteBoothSchedule } from '@/store';
import { toast } from '@/components/Toaster';

const emptyForm = b => ({ name: b.name, address: b.address, lat: b.lat, lng: b.lng, mapsUrl: b.mapsUrl, openTime: b.openTime, closeTime: b.closeTime, note: b.note });

export default function BoothAdminPage() {
  const { booth, schedule } = useStore();
  const [f, setF] = useState(() => emptyForm(booth));
  const [err, setErr] = useState('');
  const [locating, setLocating] = useState(false);
  const [sch, setSch] = useState({ date: '', name: '', address: '', time: '' });
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(''); };

  const locate = () => {
    if (!navigator.geolocation) { setErr('Browser ini tidak mendukung lokasi. Isi alamat atau tautan Google Maps manual.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => { setF(s => ({ ...s, lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) })); setLocating(false); toast('Koordinat lokasi terisi'); },
      () => { setLocating(false); setErr('Lokasi tidak bisa diambil. Izinkan akses lokasi di browser, atau isi alamat manual.'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const save = open => {
    if (open && !f.name.trim()) return setErr('Isi nama acara atau stan dulu.');
    if (open && !f.address.trim() && f.lat == null && !f.mapsUrl.trim()) return setErr('Isi alamat, tautan Google Maps, atau pakai lokasi saat ini.');
    const next = { ...f, name: f.name.trim(), address: f.address.trim(), open, updatedAt: new Date().toISOString() };
    saveBooth(next).then(() => toast(open ? 'Lokasi stan diumumkan ke pelanggan' : 'Stan ditandai tutup')).catch(e => setErr(e.message || 'Gagal menyimpan stan'));
  };

  const addSch = () => {
    if (!sch.date || !sch.name.trim()) return setErr('Jadwal butuh tanggal dan nama acara.');
    addBoothSchedule(sch).then(() => { setSch({ date: '', name: '', address: '', time: '' }); toast('Jadwal disimpan ke database'); }).catch(e => setErr(e.message || 'Gagal menambahkan jadwal'));
  };
  const link = boothMapUrl({ ...f });

  return (
    <>
      <p className="muted">Umumkan lokasi stan saat membuka booth (mis. CFD). Pelanggan langsung melihatnya di halaman <b>Lokasi Stan</b> dan banner beranda.</p>
      <div className={`card panel boothStatus ${booth.open ? 'is-open' : ''}`}>
        <div>
          <span className={`livePill ${booth.open ? '' : 'off'}`}>{booth.open && <i className="liveDot" />} {booth.open ? 'Stan sedang buka' : 'Stan tutup'}</span>
          <h3>{booth.open ? booth.name : 'Belum ada stan yang aktif'}</h3>
          <small className="muted">{booth.updatedAt ? `Terakhir diperbarui ${timeAgo(booth.updatedAt)}` : 'Belum pernah diumumkan'}</small>
        </div>
        {booth.open && <button className="btn btn-line" onClick={() => save(false)}>Tutup stan</button>}
      </div>

      <div className="card panel">
        <h3>Lokasi stan</h3>
        <label className="fld">Nama acara / stan *<input value={f.name} onChange={e => set('name', e.target.value)} placeholder="Contoh: CFD Sudirman-Thamrin" /></label>
        <label className="fld">Alamat / patokan lokasi<input value={f.address} onChange={e => set('address', e.target.value)} placeholder="Contoh: Depan Plaza Indonesia, sisi Thamrin" /></label>
        <div className="twoCol">
          <label className="fld">Jam buka<input type="time" value={f.openTime} onChange={e => set('openTime', e.target.value)} /></label>
          <label className="fld">Perkiraan tutup<input type="time" value={f.closeTime} onChange={e => set('closeTime', e.target.value)} /></label>
        </div>
        <label className="fld">Tautan Google Maps (opsional)<input value={f.mapsUrl} onChange={e => set('mapsUrl', e.target.value)} placeholder="https://maps.app.goo.gl/…" /></label>
        <div className="fld">Titik peta (GPS)
          <div className="gpsRow">
            <button type="button" className="btn btn-soft" onClick={locate} disabled={locating}><Crosshair size={16} /> {locating ? 'Mencari lokasi…' : 'Pakai lokasi saya sekarang'}</button>
            <span className="muted">{f.lat != null ? `${f.lat}, ${f.lng}` : 'Belum ada koordinat'}</span>
            {f.lat != null && <button type="button" className="linkBtn" onClick={() => setF(s => ({ ...s, lat: null, lng: null }))}>Hapus</button>}
          </div>
          <small>Buka halaman ini dari HP di lokasi stan, lalu tekan tombol di atas agar pin peta akurat.</small>
        </div>
        <label className="fld">Catatan untuk pelanggan (opsional)<input value={f.note} onChange={e => set('note', e.target.value)} placeholder="Contoh: Tenda hijau dekat panggung utama" /></label>
        {err && <span className="errMsg">{err}</span>}
        <div className="btnRow">
          <button className="btn btn-green btn-lg" onClick={() => save(true)}><MapPin size={16} /> {booth.open ? 'Perbarui lokasi' : 'Buka stan & umumkan'}</button>
          {link && <a className="btn btn-line btn-lg" href={link} target="_blank" rel="noreferrer">Cek di Maps</a>}
        </div>
      </div>

      <div className="card panel">
        <h3>Jadwal stan mendatang</h3>
        <p className="muted">Ditampilkan ke pelanggan agar tahu kapan dan di mana Just Friends buka.</p>
        <div className="schedForm">
          <input type="date" value={sch.date} onChange={e => setSch({ ...sch, date: e.target.value })} aria-label="Tanggal" />
          <input placeholder="Nama acara" value={sch.name} onChange={e => setSch({ ...sch, name: e.target.value })} aria-label="Nama acara" />
          <input placeholder="Lokasi" value={sch.address} onChange={e => setSch({ ...sch, address: e.target.value })} aria-label="Lokasi" />
          <input placeholder="Jam, mis. 06.00–10.00" value={sch.time} onChange={e => setSch({ ...sch, time: e.target.value })} aria-label="Jam" />
          <button className="btn btn-green" onClick={addSch}>Tambah</button>
        </div>
        <ul className="schedList">
          {schedule.map(s => {
            const completed = s.date < new Date().toISOString().slice(0, 10);
            return (
              <li key={s.id} className={completed ? 'schedItem completed' : 'schedItem'}>
                <b>{fmtDate(s.date)}</b>
                <span className="schedDetails">
                  <span>{s.name}{s.address && ` · ${s.address}`}{s.time && ` · ${s.time}`}</span>
                  {completed && <small className="schedCompleted">Event selesai</small>}
                </span>
                <button type="button" className="btn btn-line schedDelete" aria-label={`Hapus jadwal ${s.name}`} onClick={() => {
                  if (!window.confirm(`Hapus jadwal "${s.name}"?`)) return;
                  deleteBoothSchedule(s.id).then(() => toast('Jadwal berhasil dihapus')).catch(e => setErr(e.message || 'Gagal menghapus jadwal'));
                }}><Trash2 size={15} /> Hapus</button>
              </li>
            );
          })}
          {!schedule.length && <li className="muted">Belum ada jadwal.</li>}
        </ul>
      </div>
    </>
  );
}
