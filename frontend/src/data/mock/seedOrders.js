// Data pesanan dummy (nama dan nomor fiktif) untuk demo / pengujian rekap admin.
// Belum dipakai aplikasi; store membuang pesanan bertanda dummy saat memuat.
import { PRODUCTS } from '../products';

const D = (day, h, m = 0) => new Date(Date.UTC(2026, day > 0 ? 10 : 9, day > 0 ? day : 31 + day, h - 7, m)).toISOString();
const rows = [
  ['Nadia Putri', '081200000001', -12, 9, { melon: 2, mangga: 1 }, 'Konsumsi pribadi', 'Selesai'],
  ['Andi Saputra', '081200000002', -5, 13, { alpukat: 3 }, 'Rapat kantor', 'Selesai'],
  ['Sarah Amelia', '081200000003', 2, 10, { 'pinky-mango': 4, mangga: 2 }, 'Ulang tahun', 'Selesai'],
  ['Rizky Pratama', '081200000004', 3, 15, { 'buah-naga': 5 }, 'Arisan', 'Selesai'],
  ['Dinda Maharani', '081200000005', 5, 11, { mangga: 6, jambu: 4 }, 'Acara kampus', 'Selesai'],
  ['Fajar Ramadhan', '081200000006', 7, 8, { melon: 3 }, 'Konsumsi pribadi', 'Selesai'],
  ['Alya Nabila', '081200000007', 9, 14, { 'pinky-mango': 6 }, 'Ulang tahun', 'Selesai'],
  ['Rafi Akbar', '081200000008', 10, 16, { alpukat: 2, mix: 2 }, 'Konsumsi pribadi', 'Selesai'],
  ['Maya Lestari', '081200000009', 12, 9, { mangga: 20, 'pinky-mango': 15, melon: 15 }, 'Rapat kantor', 'Selesai'],
  ['Bima Prakoso', '081200000010', 14, 12, { jambu: 2, 'buah-naga': 2 }, 'Konsumsi pribadi', 'Selesai'],
  ['Citra Dewi', '081200000011', 16, 10, { mangga: 4 }, 'Arisan', 'Selesai'],
  ['Dimas Anggara', '081200000012', 18, 13, { 'pinky-mango': 3, alpukat: 3 }, 'Konsumsi pribadi', 'Selesai'],
  ['Eka Fitriani', '081200000013', 20, 9, { mix: 10, mangga: 10 }, 'Acara kampus', 'Selesai'],
  ['Gilang Ramadan', '081200000014', 22, 17, { melon: 5 }, 'Konsumsi pribadi', 'Diproses'],
  ['Hana Safira', '081200000015', 24, 11, { 'pinky-mango': 5, mangga: 3 }, 'Ulang tahun', 'Diproses'],
  ['Indra Wijaya', '081200000016', 26, 14, { alpukat: 4, jambu: 2 }, 'Rapat kantor', 'Diproses'],
  ['Putri Anjani', '081200000017', 27, 8, { 'pinky-mango': 2 }, 'Konsumsi pribadi', 'Dibatalkan'],
  ['Joko Santoso', '081200000018', 28, 10, { mangga: 150 }, 'Lainnya', 'Baru'],
  ['Kartika Sari', '081200000019', 29, 9, { 'buah-naga': 3, melon: 3 }, 'Arisan', 'Baru'],
  ['Kartika Sari', '081200000019', 29, 9, { 'buah-naga': 3, melon: 3 }, 'Arisan', 'Baru'],
  ['Lukman Hakim', '081200000020', 30, 15, { 'pinky-mango': 7 }, 'Acara kampus', 'Baru']
];
export const SEED_ORDERS = rows.map((r, i) => {
  const [name, phone, day, hour, items, purpose, status] = r;
  const createdAt = i === 19 ? D(day, hour, 12) : D(day, hour, i === 18 ? 0 : 20 + i);
  const bottles = Object.values(items).reduce((a, b) => a + b, 0);
  const total = Object.entries(items).reduce((a, [id, n]) => a + n * PRODUCTS.find(p => p.id === id).price, 0);
  const del = new Date(createdAt); del.setDate(del.getDate() + 3);
  return {
    id: 'JF-' + String(i + 1).padStart(4, '0'), name, phone, purpose, status, items, total, bottles, createdAt,
    date: del.toISOString().slice(0, 10), location: 'Alamat dummy (data uji)', note: '', dummy: true
  };
});
