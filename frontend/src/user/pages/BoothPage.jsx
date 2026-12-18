// Lokasi stan/booth: status buka, alamat, jam, peta, jadwal mendatang.
import { useEffect, useState } from 'react';
import { MapPin, Clock, Navigation, Info } from 'lucide-react';
import { timeAgo, fmtDate, todayStr } from '@/lib/format';
import { boothMapUrl, osmEmbed } from '@/lib/maps';
import { useStore } from '@/store';

export default function BoothPage() {
  const { booth, schedule } = useStore();
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(t); }, []);
  const link = boothMapUrl(booth);
  const upcoming = schedule.filter(s => s.date >= todayStr());
  const hours = booth.openTime || booth.closeTime ? `${booth.openTime || '…'} – ${booth.closeTime || 'selesai'}` : null;

  return (
    <main className="greenPage boothPage">
      <div className="wrap narrowWide">
        <div className="pageHead light">
          <span className="pillTag lime">Lokasi stan</span>
          <h1>Temui Kami <em>Langsung!</em></h1>
          <p>Just Friends sering buka stan di acara seperti CFD. Cek di sini apakah kami sedang buka dan di mana lokasinya.</p>
        </div>

        {booth.open ? (
          <div className="card boothCard" aria-live="polite">
            <div className="boothInfo">
              <span className="livePill"><i className="liveDot" /> Sedang buka</span>
              <h2>{booth.name}</h2>
              <ul className="boothList">
                {booth.address && <li><MapPin size={18} /> <span>{booth.address}</span></li>}
                {hours && <li><Clock size={18} /> <span>{hours}</span></li>}
                {booth.note && <li><Info size={18} /> <span>{booth.note}</span></li>}
              </ul>
              <small className="muted">Lokasi diperbarui {timeAgo(booth.updatedAt)}</small>
              {link && <a className="btn btn-green btn-lg full" href={link} target="_blank" rel="noreferrer"><Navigation size={18} /> Buka di Google Maps</a>}
            </div>
            {booth.lat != null && booth.lng != null && (
              <iframe className="boothMap" title={`Peta ${booth.name}`} src={osmEmbed(booth.lat, booth.lng)} loading="lazy" />
            )}
          </div>
        ) : (
          <div className="card panel closedCard">
            <span className="livePill off">Stan sedang tutup</span>
            <h2>Belum ada stan yang buka saat ini</h2>
            <p className="muted">Kamu tetap bisa pre-order dan kami antar lewat WhatsApp. Cek jadwal berikutnya di bawah.</p>
          </div>
        )}

        <div className="card panel" style={{ marginTop: 24 }}>
          <h3>Jadwal stan mendatang</h3>
          <ul className="schedList">
            {upcoming.map(s => (
              <li key={s.id}><b>{fmtDate(s.date)}</b><span>{s.name}{s.address && ` · ${s.address}`}{s.time && ` · ${s.time}`}</span></li>
            ))}
            {!upcoming.length && <li className="muted">Belum ada jadwal yang diumumkan.</li>}
          </ul>
        </div>
      </div>
    </main>
  );
}
