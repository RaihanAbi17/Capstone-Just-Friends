// Pesan dan tautan WhatsApp untuk konfirmasi pesanan.
// Format WhatsApp: *teks* = tebal, _teks_ = miring.
import { CONFIG } from '@/config/app.config';
import { money, sumBottles } from './format';

// "2026-12-05" -> "Sabtu, 5 Desember 2026"
const longDate = d => new Date(`${d}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export function waMessage(order, menu) {
  const items = Object.entries(order.items)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => {
      const p = menu.find(x => x.id === id);
      return `• ${n}x ${p?.name || id}${p ? ` — ${money(p.price * n)}` : ''}`;
    });
  // Pesanan lama hanya punya satu kolom `location`.
  const address = order.address ?? order.location;

  return [
    'Halo Just Friends! Saya mau pre-order.',
    '',
    `*No. Pesanan:* ${order.id}`,
    '',
    '*DATA PEMESAN*',
    `Nama: ${order.name}`,
    `Tanggal: ${longDate(order.date)}`,
    `Keperluan: ${order.purpose}`,
    '',
    '*PESANAN*',
    ...items,
    '',
    `Jumlah: ${sumBottles(order.items)} botol`,
    `*Estimasi total: ${money(order.total)}*`,
    '',
    '*PENGANTARAN*',
    address ? `Alamat: ${address}` : null,
    order.addressNote ? `Patokan: ${order.addressNote}` : null,
    order.mapUrl ? `Titik peta: ${order.mapUrl}` : null,
    order.note ? `\n*Catatan:* ${order.note}` : null,
    '',
    'Mohon dikonfirmasi ya. Terima kasih!'
  ]
    .filter(line => line !== null)
    .join('\n');
}

export const waLink = text => `https://wa.me/${CONFIG.waNumber}?text=${encodeURIComponent(text)}`;
