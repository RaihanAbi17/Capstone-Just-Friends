// Konfirmasi pesanan + tautan WhatsApp admin (Figma: Order Success).
import { useEffect } from 'react';
import { Copy, Users } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { money, fmtDate } from '@/lib/format';
import { waMessage, waLink } from '@/lib/whatsapp';
import { navigate, Link } from '@/router/router';
import { useMenu, useStore } from '@/store';
import { toast } from '@/components/Toaster';

// Salin teks pesan; bila clipboard diblokir browser, beri tahu pelanggan.
const copy = text => {
  if (!navigator.clipboard) { toast('Browser tidak mengizinkan salin otomatis. Tekan "Buka WhatsApp Admin".'); return; }
  navigator.clipboard.writeText(text).then(() => toast('Pesan disalin'), () => toast('Gagal menyalin. Tekan "Buka WhatsApp Admin".'));
};

export default function ConfirmPage() {
  const menu = useMenu();
  const { orders, lastOrderId } = useStore();
  const order = orders.find(o => o.id === lastOrderId);
  useEffect(() => { if (!order) navigate(ROUTES.order); }, [order]);
  if (!order) return null;
  const msg = waMessage(order, menu);
  const items = Object.entries(order.items).map(([id, n]) => `${n} × ${menu.find(p => p.id === id)?.name}`).join(', ');
  return (
    <main className="greenPage confirmPage">
      <div className="wrap narrow">
        <div className="successCard">
          <span className="successIcon"><Users size={40} strokeWidth={1.6} /></span>
          <h1>Yeay, Pesananmu Sudah Kami Catat!</h1>
          <p>Satu langkah lagi: lanjut ke WhatsApp buat konfirmasi pesanan dan pembayaran ke admin Just Friends.</p>
          <dl className="receipt">
            <div><dt>No. pesanan</dt><dd>{order.id}</dd></div>
            <div><dt>Nama</dt><dd>{order.name}</dd></div>
            <div><dt>Pesanan</dt><dd>{items}</dd></div>
            <div><dt>Tanggal</dt><dd>{fmtDate(order.date)}</dd></div>
            <div><dt>Peruntukan</dt><dd>{order.purpose}</dd></div>
            <div><dt>Alamat</dt><dd>{(order.address ?? order.location) || '—'}</dd></div>
            {order.addressNote && <div><dt>Patokan</dt><dd>{order.addressNote}</dd></div>}
            {order.mapUrl && <div><dt>Titik peta</dt><dd><a href={order.mapUrl} target="_blank" rel="noreferrer">Buka di peta</a></dd></div>}
            <div><dt>Catatan</dt><dd>{order.note || '—'}</dd></div>
            <div className="grand"><dt>Estimasi total</dt><dd>{money(order.total)}</dd></div>
          </dl>
          <a className="btn btn-wa full" href={waLink(msg)} target="_blank" rel="noreferrer">Buka WhatsApp Admin</a>
          <Link to={ROUTES.home} className="btn btn-secondary full">Kembali ke beranda</Link>
          <button type="button" className="linkBtn" onClick={() => copy(msg)}><Copy size={14} /> Salin isi pesan</button>
          <small className="disclaimer">Pembayaran lewat chat WhatsApp (QRIS/transfer). Website belum memproses pembayaran.</small>
        </div>
      </div>
    </main>
  );
}
