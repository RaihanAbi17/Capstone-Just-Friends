// Perencana paket bulk order: memilih varian & jumlah botol sesuai tamu, budget, dan selera.
import { CONFIG } from '@/config/app.config';

function distribute(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map(w => (w / sum) * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

export function planBulk({ guests, budget, tastes, note }, menu) {
  guests = Math.max(guests, CONFIG.bulkMinBottles);
  const avail = menu.filter(p => p.available);
  if (!avail.length) return null;
  const lessSweet = /(tidak|nggak|gak|ga|kurang|jangan)\s+(terlalu\s+)?manis|tanpa\s+gula|rendah\s+gula/i.test(note || '');
  const scored = avail
    .map(p => {
      let s = tastes.filter(t => p.tags.includes(t)).length * 2 + (p.best ? 1 : 0);
      if (lessSweet) s += p.tags.includes('Manis') ? -1 : 1;
      return { p, s };
    })
    .sort((a, b) => b.s - a.s || a.p.price - b.p.price);
  const picks = scored.slice(0, 3).map(x => x.p);
  const counts = distribute(guests, [5, 3, 2].slice(0, picks.length));
  let items = picks.map((p, i) => ({ p, n: counts[i] }));
  const cost = () => items.reduce((a, i) => a + i.n * i.p.price, 0);
  const cheapest = [...avail].sort((a, b) => a.price - b.price)[0];

  let adjusted = false;
  while (cost() > budget) {
    const top = items.filter(i => i.n > 0).sort((a, b) => b.p.price - a.p.price)[0];
    if (!top || top.p.price <= cheapest.price) break;
    top.n--;
    let c = items.find(i => i.p.id === cheapest.id);
    if (!c) { c = { p: cheapest, n: 0 }; items.push(c); }
    c.n++;
    adjusted = true;
  }
  let short = false;
  while (cost() > budget) {
    const top = items.filter(i => i.n > 0).sort((a, b) => b.p.price - a.p.price)[0];
    if (!top) break;
    top.n--;
    short = true;
  }
  items = items.filter(i => i.n > 0);
  const total = cost();
  const bottles = items.reduce((a, i) => a + i.n, 0);
  const lead = items[0]?.p;
  const reasons = [];
  if (lead) reasons.push(`${lead.name} jadi andalan karena ${tastes.some(t => lead.tags.includes(t)) ? 'cocok dengan selera yang kamu pilih' : 'paling aman disukai banyak orang'}.`);
  if (items[1]) reasons.push(`${items[1].p.name} dan varian lainnya menambah pilihan supaya tamu tidak bosan.`);
  if (lessSweet) reasons.push('Catatanmu soal manis diperhitungkan: varian yang tidak terlalu manis diprioritaskan.');
  if (adjusted) reasons.push('Sebagian botol diganti ke varian yang lebih terjangkau supaya pas dengan budget.');
  if (short) reasons.push(`Budget hanya cukup untuk ${bottles} dari ${guests} botol. Naikkan budget atau kurangi tamu untuk 1 botol per orang.`);
  return { items, total, bottles, guests, budget, remaining: budget - total, adjusted, short, reasons };
}
