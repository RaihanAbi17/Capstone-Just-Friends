// Global state UI. Data utama (pesanan/menu/stan/pengaturan) dimuat dan disimpan ke backend.
import { useSyncExternalStore } from 'react';
import { STORAGE_KEY } from '@/config/app.config';
import { DEFAULT_INFO, DEFAULT_BOOTH } from '@/data/defaults';
import { PRODUCTS } from '@/data/products';
import { api, saveToken } from '@/lib/api';

const fresh = () => ({ orders: [], overrides: {}, apiProducts: [], info: DEFAULT_INFO, booth: DEFAULT_BOOTH, schedule: [], cart: {}, notify: [], dismissed: [], lastOrderId: null, orderDraft: null });
function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const saved = JSON.parse(raw); return { ...fresh(), ...saved, orders: (saved.orders || []).filter(o => !o.dummy && !String(o.location || '').toLowerCase().includes('dummy')) }; }
  } catch {}
  return fresh();
}
let state = { ...read(), admin: false, apiReady: false, apiError: '' };
const subs = new Set();
function publish() { subs.forEach(f => f()); }
export function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { const { admin, ...persist } = state; localStorage.setItem(STORAGE_KEY, JSON.stringify(persist)); } catch {}
  publish();
}
const normalizeProduct = p => ({ ...p, desc: p.description ?? p.desc ?? '', img: p.img || p.image_url || '', tags: p.tags || [], accent: p.accent || p.accent_color || '#237f43', best: p.best ?? p.is_best ?? false, available: p.available ?? p.is_available ?? true });
function normalizeOrder(o) {
  const code = o.code || o.id || '';
  const address = o.address || '';
  const addressNote = o.addressNote || o.address_note || '';
  const mapUrl = o.mapUrl || o.map_url || '';
  const location = o.location || [address, addressNote && `Patokan: ${addressNote}`, mapUrl && `Titik: ${mapUrl}`].filter(Boolean).join(' · ');
  return { ...o, id: String(code), name: o.name || o.customer_name || '', phone: o.phone || '', date: String(o.date || o.delivery_date || '').slice(0,10), purpose: o.purpose || '', address, addressNote, mapUrl, location, total: Number(o.total ?? o.total_amount ?? 0), status: o.status || 'Baru', createdAt: o.createdAt || o.created_at || new Date().toISOString(), items: typeof o.items === 'string' ? JSON.parse(o.items) : (o.items || {}) };
}
export async function initializePublicData() {
  try {
    const [products, settings, booth] = await Promise.all([api('/products'), api('/settings'), api('/booth')]);
    setState({
      apiProducts: (products.products || []).map(normalizeProduct), overrides: {},
      info: { ...DEFAULT_INFO, ...(settings || {}) },
      booth: { ...DEFAULT_BOOTH, ...(booth.booth || {}) },
      schedule: (booth.schedule || []).map(s => ({ ...s, date: String(s.eventDate || s.event_date || '').slice(0,10), time: s.timeText || s.time_text || '' })),
      apiReady: true, apiError: ''
    });
  } catch (e) {
    setState({ apiReady: false, apiError: e.message });
    console.error('Public API initialization:', e.message);
  }
}
export async function refreshPublicBoothData() {
  try {
    const result = await api('/booth');
    setState({
      booth: { ...DEFAULT_BOOTH, ...(result.booth || {}) },
      schedule: (result.schedule || []).map(s => ({
        ...s,
        id: String(s.id),
        date: String(s.eventDate || s.event_date || '').slice(0, 10),
        time: s.timeText || s.time_text || ''
      }))
    });
  } catch (e) {
    console.error('Public booth refresh:', e.message);
  }
}

export async function restoreAdminSession() {
  if (!localStorage.getItem('justfriends_admin_token')) return;
  try {
    await api('/admin/me');
    setState({ admin: true });
    await loadAdminData();
  } catch {
    saveToken('');
    setState({ admin: false });
  }
}
export async function loginAdmin(username, password) {
  const result = await api('/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) });
  saveToken(result.token);
  try {
    await loadAdminData();
    setState({ admin: true });
    return result.admin;
  } catch (e) {
    saveToken('');
    setState({ admin: false });
    throw e;
  }
}
export async function loadAdminData() {
  const [orders, products, settings, booth, schedules] = await Promise.all([
    api('/admin/orders'), api('/admin/products'), api('/settings'), api('/booth'), api('/admin/schedules')
  ]);
  const normalizedOrders = (orders.orders || []).map(normalizeOrder);
  setState({
    orders: normalizedOrders, dismissed: normalizedOrders.filter(o => o.dismissed).map(o => o.id), overrides: {},
    apiProducts: (products.products || []).map(normalizeProduct),
    info: { ...DEFAULT_INFO, ...(settings || {}) },
    booth: { ...DEFAULT_BOOTH, ...(booth.booth || {}) },
    schedule: (schedules.schedule || []).map(s => ({ ...s, id: String(s.id), date: String(s.eventDate || s.event_date || '').slice(0,10), time: s.timeText || s.time_text || '' })),
    apiReady: true, apiError: ''
  });
}
export async function createOrder(payload) {
  const result = await api('/orders', { method: 'POST', body: JSON.stringify(payload) });
  // POST response sengaja minimal; lengkapi receipt dari form, sementara total/id resmi berasal dari API.
  const order = normalizeOrder({
    ...payload, ...result,
    name: payload.name, phone: payload.phone, date: payload.date, purpose: payload.purpose,
    address: payload.address, addressNote: payload.addressNote, mapUrl: payload.mapUrl,
    note: payload.note, items: result.items || payload.items,
    total: result.total_amount ?? result.total, createdAt: result.created_at || new Date().toISOString()
  });
  setState(s => ({ orders: [...s.orders, order], cart: {}, lastOrderId: order.id, orderDraft: null }));
  return order;
}
export async function updateOrderStatus(id, status) {
  await api(`/admin/orders/${encodeURIComponent(id.replace(/^JF-/, ''))}`, { method: 'PATCH', body: JSON.stringify({ status }) });
  setState(s => ({ orders: s.orders.map(o => o.id === id ? { ...o, status } : o) }));
}
export async function dismissOrderFlag(id) {
  await api(`/admin/orders/${encodeURIComponent(id.replace(/^JF-/, ''))}`, { method: 'PATCH', body: JSON.stringify({ flagDismissed: true }) });
  setState(s => ({ dismissed: [...new Set([...s.dismissed, id])] }));
}
export async function saveProduct(id, patch) {
  const payload = {};
  if (patch.price !== undefined) payload.price = patch.price;
  if (patch.available !== undefined) payload.is_available = patch.available;
  await api(`/admin/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) });
  setState(s => ({ apiProducts: s.apiProducts.map(p => p.id === id ? { ...p, ...patch } : p), overrides: { ...s.overrides, [id]: { ...(s.overrides[id] || {}), ...patch } } }));
}
export async function saveStoreSettings(info) {
  await api('/admin/settings', { method: 'PUT', body: JSON.stringify(info) });
  setState({ info });
}
export async function saveBooth(booth) {
  await api('/admin/booth', { method: 'PUT', body: JSON.stringify(booth) });
  setState({ booth });
}
export async function addBoothSchedule(s) {
  const result = await api('/admin/schedules', { method: 'POST', body: JSON.stringify({ eventDate: s.date, name: s.name, address: s.address, timeText: s.time }) });
  setState(st => ({ schedule: [...st.schedule, { ...result, id: String(result.id), date: String(result.eventDate).slice(0,10), time: result.timeText || '' }].sort((a,b)=>a.date.localeCompare(b.date)) }));
}
export async function deleteBoothSchedule(id) {
  await api(`/admin/schedules/${encodeURIComponent(id)}`, { method: 'DELETE' });
  setState(st => ({ schedule: st.schedule.filter(x => String(x.id) !== String(id)) }));
}
export async function logoutAdmin() {
  try { await api('/admin/logout', { method: 'POST' }); } catch {}
  saveToken('');
  setState({ admin: false });
}
// Storage event remains for cart/draft sync in same browser tabs.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key !== STORAGE_KEY) return;
    state = { ...read(), admin: state.admin, apiReady: state.apiReady, apiError: state.apiError };
    publish();
  });
}
export const resetDemo = () => setState({ ...fresh(), admin: state.admin });
export function useStore() { return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => state); }
