// Perhitungan rekap pesanan untuk dashboard admin.

export const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Pesanan yang dihitung dalam rekap (yang dibatalkan tidak ikut).
export const activeOrders = orders => orders.filter(o => o.status !== 'Dibatalkan');

export function topVariant(orders, menu) {
  const t = {};
  activeOrders(orders).forEach(o => Object.entries(o.items).forEach(([id, n]) => { t[id] = (t[id] || 0) + n; }));
  const best = Object.entries(t).sort((a, b) => b[1] - a[1])[0];
  return best ? { name: menu.find(p => p.id === best[0])?.name || best[0], n: best[1] } : null;
}
