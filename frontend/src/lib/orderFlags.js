// Pendeteksi pesanan ganda / tidak wajar. Hasilnya hanya peringatan untuk admin.
import { CONFIG } from '@/config/app.config';
import { sumBottles } from './format';
import { normPhone } from './phone';

export function detectFlags(orders, dismissed = []) {
  const sorted = [...orders].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const flags = {};
  sorted.forEach((o, i) => {
    const f = [];
    for (let j = 0; j < i; j++) {
      const p = sorted[j];
      const mins = Math.abs(new Date(o.createdAt) - new Date(p.createdAt)) / 60000;
      if (mins > CONFIG.dupWindowMinutes) continue;
      const samePhone = normPhone(o.phone) === normPhone(p.phone);
      const sameName = norm(o.name) === norm(p.name);
      if (samePhone || sameName) f.push({ type: 'dup', text: `Mirip ${p.id} (${samePhone ? 'nomor sama' : 'nama sama'}, selisih ${Math.round(mins)} menit)` });
    }
    const bottles = sumBottles(o.items);
    if (bottles > CONFIG.maxBottlesPerOrder) f.push({ type: 'qty', text: `Jumlah ${bottles} botol melebihi batas wajar (${CONFIG.maxBottlesPerOrder})` });
    if (f.length && !dismissed.includes(o.id)) flags[o.id] = f;
  });
  return flags;
}
