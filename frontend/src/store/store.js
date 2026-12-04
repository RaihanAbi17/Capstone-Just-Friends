// State global sederhana + persistensi localStorage (tanpa library).
// Catatan: data hanya sinkron antar tab di browser yang sama. Lintas perangkat butuh backend (lihat README).
import { useSyncExternalStore } from 'react';
import { STORAGE_KEY } from '@/config/app.config';
import { DEFAULT_INFO, DEFAULT_BOOTH } from '@/data/defaults';

const fresh = () => ({ orders: [], overrides: {}, info: DEFAULT_INFO, booth: DEFAULT_BOOTH, schedule: [], cart: {}, notify: [], dismissed: [], lastOrderId: null, orderDraft: null });

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const saved = JSON.parse(raw); return { ...fresh(), ...saved, orders: (saved.orders || []).filter(o => !o.dummy && !String(o.location || '').toLowerCase().includes('dummy')) }; }
  } catch { /* storage tidak tersedia */ }
  return fresh();
}

// `admin` (status login) sengaja tidak disimpan: tiap muat ulang harus login lagi.
let state = { ...read(), admin: false };
const subs = new Set();

export function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try {
    const { admin, ...persist } = state; // eslint-disable-line no-unused-vars
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persist));
  } catch { /* abaikan */ }
  subs.forEach(f => f());
}

// Sinkronisasi antar tab/jendela browser yang sama (data booth muncul langsung di tab pelanggan).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key !== STORAGE_KEY) return;
    state = { ...read(), admin: state.admin };
    subs.forEach(f => f());
  });
}

export const resetDemo = () => setState({ ...fresh(), admin: state.admin });

export function useStore() {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => state);
}
