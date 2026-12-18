// Konfigurasi publik frontend. Jangan menaruh secret server di sini.
const env = import.meta.env;
export const CONFIG = {
  brand: 'Just Friends',
  tagline: 'Freshly Blended Juice',
  waNumber: (env.VITE_WA_NUMBER || '6285798457522').replace(/\\D/g, ''),
  instagram: env.VITE_INSTAGRAM || 'justfriends.drink',
  tiktok: env.VITE_TIKTOK || 'justfriends.drink',
  bulkMinBottles: 20,
  dupWindowMinutes: 60,
  maxBottlesPerOrder: 100
};
export const STORAGE_KEY = 'justfriends-proto-v4';
