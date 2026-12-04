// Konfigurasi aplikasi. Nilai bisa ditimpa lewat file .env (lihat .env.example).
const env = import.meta.env;

export const CONFIG = {
  brand: 'Just Friends',
  tagline: 'Freshly Blended Juice',
  // Nomor WhatsApp resmi (format internasional tanpa +).
  waNumber: env.VITE_WA_NUMBER || '6281257087916',
  instagram: env.VITE_INSTAGRAM || 'justfriends.drink',
  tiktok: env.VITE_TIKTOK || 'justfriends.drink',
  // Minimum bulk order (botol), dikonfirmasi PIC.
  bulkMinBottles: 20,
  // Kriteria deteksi pesanan ganda / tidak wajar (asumsi tim, bisa diubah).
  dupWindowMinutes: 60,
  maxBottlesPerOrder: 100,
  // Akun demo admin. Hanya pengaman tampilan, BUKAN keamanan sungguhan:
  // nilai ini ikut terbawa ke bundle browser. Ganti dengan auth server saat ada backend.
  adminUser: env.VITE_ADMIN_USER || 'admin',
  adminPass: env.VITE_ADMIN_PASS || 'justfriends'
};

// Kunci localStorage. Naikkan versinya bila bentuk data berubah.
export const STORAGE_KEY = 'justfriends-proto-v3';
