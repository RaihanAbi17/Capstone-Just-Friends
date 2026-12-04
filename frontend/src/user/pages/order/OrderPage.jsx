// Formulir pre-order: isi keranjang + data pemesan, lalu simpan dan lanjut ke konfirmasi.
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Trash2, LocateFixed, MapPin, X } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { PURPOSES } from '@/data/products';
import { money, todayStr, sumBottles } from '@/lib/format';
import { validPhone } from '@/lib/phone';
import { navigate, Link } from '@/router/router';
import { useMenu, useCart, useStore, setQty, setState, setCart } from '@/store';
import { toast } from '@/components/Toaster';
import { Stepper } from '@/user/components/Stepper';
import { ProductImage } from '@/user/components/ProductImage';

const EMPTY = { name: '', phone: '', date: '', purpose: PURPOSES[0], address: '', addressNote: '', mapUrl: '', note: '' };

// Aturan validasi per kolom: kembalikan pesan error, atau '' bila sudah benar. `f` = seluruh isian.
const CHECKS = {
  name: v => (v.trim().length < 2 ? 'Isi nama minimal 2 huruf.' : ''),
  phone: v => (!validPhone(v) ? 'Nomor WhatsApp tidak valid. Contoh: 081234567890.' : ''),
  date: v => (!v ? 'Pilih tanggal pesanan.' : v < todayStr() ? 'Tanggal tidak boleh sudah lewat.' : ''),
  // Alamat boleh kosong bila titik lokasi sudah dibagikan.
  address: (v, f) => (!f.mapUrl && v.trim().length < 5 ? 'Ketik alamat lengkap, atau bagikan titik lokasi.' : '')
};

export default function OrderPage() {
  const menu = useMenu();
  const { orders, orderDraft } = useStore();
  const { cart, lines, count, total } = useCart();
  // Draft disimpan agar isian tidak hilang saat pelanggan kembali memilih menu lalu balik lagi.
  const [f, setF] = useState(() => ({ ...EMPTY, ...(orderDraft || {}), address: orderDraft?.address ?? orderDraft?.location ?? '' }));
  const [err, setErr] = useState({});
  const [locating, setLocating] = useState(false);
  const focusErr = useRef(false);
  const available = menu.filter(p => p.available);
  const soon = menu.filter(p => !p.available);
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); if (err[k]) setErr(e => ({ ...e, [k]: undefined })); };

  useEffect(() => { setState({ orderDraft: f }); }, [f]);

  // Setelah error tampil, arahkan ke kolom pertama yang perlu diperbaiki.
  useEffect(() => {
    if (!focusErr.current) return;
    focusErr.current = false;
    const el = document.querySelector('[data-err="true"]');
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus({ preventScroll: true }); }
  }, [err]);

  // Simpan titik GPS sebagai tautan Google Maps, terpisah dari alamat yang diketik.
  const shareLocation = () => {
    if (!navigator.geolocation) { toast('Browser tidak mendukung berbagi lokasi'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const url = `https://maps.google.com/?q=${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`;
        setF(s => ({ ...s, mapUrl: url }));
        setErr(e => ({ ...e, address: undefined }));
        setLocating(false);
        toast('Titik lokasi ditambahkan');
      },
      () => { setLocating(false); toast('Lokasi tidak bisa diambil. Izinkan akses lokasi atau ketik alamat.'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const validate = () => {
    const e = {};
    if (!count) e.items = 'Pilih minimal 1 botol.';
    Object.keys(CHECKS).forEach(k => { const m = CHECKS[k](f[k], f); if (m) e[k] = m; });
    return e;
  };
  // Cek satu kolom saat pelanggan selesai mengisinya (hanya bila sudah ada isinya).
  const checkOne = k => { if (f[k] && CHECKS[k]) setErr(e => ({ ...e, [k]: CHECKS[k](f[k], f) || undefined })); };

  const submit = ev => {
    ev.preventDefault();
    const e = validate();
    focusErr.current = true;
    setErr(e);
    if (Object.keys(e).length) return;
    const max = orders.reduce((a, o) => Math.max(a, parseInt(o.id.replace(/\D/g, ''), 10) || 0), 0);
    const items = Object.fromEntries(lines.map(l => [l.p.id, l.n]));
    const address = f.address.trim();
    const addressNote = f.addressNote.trim();
    // `location` = gabungan satu baris, dipakai tabel & ekspor CSV di dashboard admin.
    const location = [address, addressNote && `Patokan: ${addressNote}`, f.mapUrl && `Titik: ${f.mapUrl}`].filter(Boolean).join(' · ');
    const order = {
      id: 'JF-' + String(max + 1).padStart(4, '0'),
      name: f.name.trim(), phone: f.phone.trim(), date: f.date, purpose: f.purpose, address, addressNote, mapUrl: f.mapUrl, location, note: f.note.trim(),
      items, total, bottles: sumBottles(items), status: 'Baru', createdAt: new Date().toISOString()
    };
    setState(s => ({ orders: [...s.orders, order], cart: {}, lastOrderId: order.id, orderDraft: null }));
    navigate(ROUTES.confirm);
  };

  const field = (k, label, props = {}) => (
    <label className="fld">{label}
      <input value={f[k]} onChange={e => set(k, e.target.value)} onBlur={() => checkOne(k)} aria-invalid={!!err[k]} aria-describedby={err[k] ? `err-${k}` : undefined} data-err={!!err[k]} {...props} />
      {err[k] && <span className="errMsg" id={`err-${k}`}>{err[k]}</span>}
    </label>
  );

  const errCount = Object.values(err).filter(Boolean).length;

  return (
    <main className="greenPage">
      <div className="wrap">
        <div className="pageHead light">
          <span className="pillTag lime">Formulir pemesanan</span>
          <h1>Lengkapi Pesananmu!</h1>
          <p>Isi data singkat, lalu admin Just Friends akan menghubungi melalui WhatsApp.</p>
        </div>
        <form className="orderGrid" onSubmit={submit} noValidate>
          <section className="creamCard">
            <div className="panelHead">
              <div><h2>Jus yang Kamu Pilih</h2><small>Pastikan varian dan jumlahnya sudah sesuai.</small></div>
              {count > 0 && <button type="button" className="linkBtn" onClick={() => setCart({})}><Trash2 size={14} /> Kosongkan</button>}
            </div>
            <ul className="orderList">
              {available.map(p => {
                const n = cart[p.id] || 0;
                return (
                  <li key={p.id} className={n ? 'picked' : ''}>
                    <span className="thumb"><ProductImage p={p} /></span>
                    <div className="grow">
                      <b>{p.name}</b><small>{money(p.price)}/botol</small>
                      <Stepper value={n} onChange={v => setQty(p.id, v)} label={`Jumlah ${p.name}`} />
                    </div>
                    <b className="lineTotal">{money(p.price * n)}</b>
                  </li>
                );
              })}
            </ul>
            {soon.length > 0 && <p className="soonInline">Segera hadir (belum bisa dipesan): {soon.map(p => p.name).join(', ')}.</p>}
            <p className="soonInline">Pesan banyak untuk acara? Coba <Link to={ROUTES.bulk}>Asisten Paket AI</Link>.</p>
            {err.items && <span className="errMsg" data-err="true" tabIndex={-1}>{err.items}</span>}
            <div className="sum">
              <span>Jumlah Jus</span><b>{count} botol</b>
              <span className="big">Total pesanan</span><b className="big">{money(total)}</b>
              <small>Harga total akan dikonfirmasi melalui WhatsApp.</small>
            </div>
          </section>

          <section className="creamCard">
            <div className="panelHead"><div><h2 className="display">Data Pemesan</h2><small>Lengkapi informasi untuk proses pesanan.</small></div></div>
            {field('name', 'Nama pelanggan *', { placeholder: 'Masukkan nama lengkap', autoComplete: 'name' })}
            {field('phone', 'Nomor WhatsApp *', { type: 'tel', placeholder: '08xxxxxxxxxx', inputMode: 'tel', autoComplete: 'tel' })}
            {field('date', 'Tanggal pesanan *', { type: 'date', min: todayStr() })}
            <label className="fld">Kegiatan / Acara
              <select value={f.purpose} onChange={e => set('purpose', e.target.value)}>{PURPOSES.map(x => <option key={x}>{x}</option>)}</select>
            </label>
            <fieldset className="addressBox">
              <legend>Alamat pengantaran *</legend>
              <label className="fld">Alamat lengkap
                <textarea rows="3" placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kota" autoComplete="street-address" value={f.address} onChange={e => set('address', e.target.value)} onBlur={() => checkOne('address')} aria-invalid={!!err.address} aria-describedby={err.address ? 'err-address' : undefined} data-err={!!err.address} />
                {err.address && <span className="errMsg" id="err-address">{err.address}</span>}
              </label>
              {field('addressNote', 'Catatan alamat / patokan (opsional)', { placeholder: 'Contoh: pagar hijau, sebelah minimarket, titip satpam' })}
              {f.mapUrl ? (
                <div className="pinRow">
                  <MapPin size={18} />
                  <span className="grow"><b>Titik lokasi sudah ditambahkan</b> · <a href={f.mapUrl} target="_blank" rel="noreferrer">Cek di peta</a></span>
                  <button type="button" className="linkBtn" onClick={() => set('mapUrl', '')}><X size={14} /> Hapus</button>
                </div>
              ) : null}
              <div className="shareRow">
                <button type="button" className="btn btn-primary btn-sm" onClick={shareLocation} disabled={locating}><LocateFixed size={15} /> {locating ? 'Mencari lokasi…' : f.mapUrl ? 'Perbarui titik lokasi' : 'Share lokasi sekarang'}</button>
                <small>Opsional, bantu kurir menemukan alamatmu</small>
              </div>
            </fieldset>
            <label className="fld">Catatan untuk penjual (opsional)
              <textarea rows="3" placeholder="Contoh: varian jus boleh dicampur, gelas dibagi, detail lainnya…" value={f.note} onChange={e => set('note', e.target.value)} />
            </label>
            {errCount > 0 && (
              <p className="formAlert" role="alert">Masih ada {errCount} data yang perlu dilengkapi. Cek kolom bertanda merah.</p>
            )}
            <div className="submitRow">
              <small>{count ? `${count} botol · ${money(total)}. ` : ''}Formulir pesanan akan diteruskan ke WhatsApp Just Friends.</small>
              <button className="btn btn-primary" type="submit">Verifikasi Pesanan <ArrowRight size={16} /></button>
            </div>
          </section>
        </form>
      </div>
    </main>
  );
}
