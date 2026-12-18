// Cara pesan (4 langkah) + info pre-order.
import { CalendarDays, MapPin, Flag } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { Link } from '@/router/router';

const STEPS = [
  ['01', 'Pilih varian', 'Lihat menu, tentukan jus yang kamu mau.'],
  ['02', 'Isi formulir', 'Nama, nomor WhatsApp, jumlah, dan catatan.'],
  ['03', 'Lanjut WhatsApp', 'Konfirmasi & bayar lewat chat admin.'],
  ['04', 'Jus diantar', 'Diracik menjelang jadwal antar. Segar!']
];

export default function StepsSection({ info }) {
  const infoCells = [
    [CalendarDays, 'Jadwal Pre-Order', info.schedule, null],
    [MapPin, 'Area Pengantaran', info.area, null],
    [Flag, 'Ketemu di Stan', 'Sering buka stan di area Car Free Day. Cek lokasinya di sini.', ROUTES.booth]
  ];
  return (
    <section className="section howTo" id="steps">
      <div className="wrap">
        <div className="sectionHead">
          <div><span className="eyebrow">Info pre-order</span><h2>4 Langkah, Jus<br />Sampai di Tanganmu.</h2></div>
          <p>Semua pesanan pakai sistem pre-order, jadi buahnya dibeli sesuai jumlah pesanan dan jusnya selalu fresh.</p>
        </div>
        <div className="steps">
          {STEPS.map(([n, t, d], k) => <div className={`sticker s${k + 1}`} key={n}><b>{n}</b><h3>{t}</h3><p>{d}</p></div>)}
        </div>
        <div className="infoStrip">
          {infoCells.map(([Icon, t, v, to]) => {
            const body = (
              <>
                <span className="infoIcon"><Icon size={25} /></span>
                <div><strong>{t}</strong><p>{v || 'Segera diinformasikan admin'}</p>{!v && <span className="statusPill warn">Menunggu PIC</span>}</div>
              </>
            );
            return to ? <Link key={t} to={to} className="infoCell link">{body}</Link> : <div key={t} className="infoCell">{body}</div>;
          })}
        </div>
      </div>
    </section>
  );
}
