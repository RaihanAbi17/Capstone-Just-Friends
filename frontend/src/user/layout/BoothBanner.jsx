// Banner lokasi stan (tampil di beranda saat stan buka).
import { useEffect, useState } from 'react';
import { MapPin, ArrowRight } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { timeAgo } from '@/lib/format';
import { navigate } from '@/router/router';
import { useStore } from '@/store';

export function BoothBanner() {
  const { booth } = useStore();
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(t); }, []);
  if (!booth.open) return null;
  return (
    <div className="boothBanner">
      <div className="wrap boothBannerIn">
        <span className="livePill"><i className="liveDot" /> Stan sedang buka</span>
        <div className="grow"><b>{booth.name}</b> · <MapPin size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> {booth.address || 'Lihat peta'}
          {booth.closeTime && <> · sampai {booth.closeTime}</>} <small>(diperbarui {timeAgo(booth.updatedAt)})</small></div>
        <button className="btn btn-dark btn-sm" onClick={() => navigate(ROUTES.booth)}>Lihat lokasi <ArrowRight size={14} /></button>
      </div>
    </div>
  );
}
