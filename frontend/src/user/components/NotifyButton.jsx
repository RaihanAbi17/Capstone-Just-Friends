// Tombol "Ingatkan saya" untuk varian yang belum tersedia.
import { Bell, BellRing } from 'lucide-react';
import { setState, useStore } from '@/store';
import { toast } from '@/components/Toaster';

export function NotifyButton({ p, compact }) {
  const { notify } = useStore();
  const on = notify.includes(p.id);
  return (
    <button
      type="button"
      className={`btn ${on ? 'btn-soft' : 'btn-line'} ${compact ? 'btn-sm' : ''}`}
      onClick={() => {
        setState(s => ({ notify: on ? s.notify.filter(x => x !== p.id) : [...s.notify, p.id] }));
        toast(on ? 'Pengingat dibatalkan' : `Oke! Kami ingatkan saat ${p.name} tersedia`);
      }}
    >
      {on ? <BellRing size={14} /> : <Bell size={14} />} {on ? 'Pengingat aktif' : 'Ingatkan saya'}
    </button>
  );
}
