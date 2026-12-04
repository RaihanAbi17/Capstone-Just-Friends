// Notifikasi singkat. Panggil toast('pesan') dari mana saja; <Toaster /> dipasang sekali di App.
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';

let pushToast = () => {};
export const toast = msg => pushToast(msg);

export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    pushToast = msg => {
      const id = Math.random();
      setItems(a => [...a, { id, msg }]);
      setTimeout(() => setItems(a => a.filter(x => x.id !== id)), 2800);
    };
  }, []);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map(t => <div key={t.id} className="toast"><Check size={16} /> {t.msg}</div>)}
    </div>
  );
}
