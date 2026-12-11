// Ekspor rekap pesanan ke CSV yang rapi dibuka di Excel (regional Indonesia).
import { sumBottles } from '@/lib/format';

export function exportOrdersCsv(rows, menu) {
  // Titik koma cocok dengan pengaturan regional Excel Indonesia.
  // Kolom varian dipisah agar jumlah tiap produk mudah dibaca dan direkap.
  const productColumns = menu.map(p => p.name);
  const head = ['ID Pesanan', 'Nama Pelanggan', 'Nomor WhatsApp', 'Tanggal Masuk', 'Tanggal Pesanan', 'Keperluan', 'Lokasi Pengantaran', ...productColumns, 'Jumlah Botol', 'Total (Rp)', 'Status', 'Catatan'];
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
  const dateOnly = value => {
    if (!value) return '';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(d);
  };
  const body = rows.map(o => [
    o.id, o.name, o.phone, dateOnly(o.createdAt), dateOnly(o.date), o.purpose, o.location,
    ...menu.map(p => Number(o.items?.[p.id] || 0)),
    sumBottles(o.items), Number(o.total || 0), o.status, o.note || ''
  ]);
  const csv = ['sep=;', head.map(esc).join(';'), ...body.map(r => r.map(esc).join(';'))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Rekap-Pesanan-Just-Friends.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
