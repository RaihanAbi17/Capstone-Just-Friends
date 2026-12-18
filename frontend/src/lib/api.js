// Semua komunikasi frontend ke backend melalui helper ini.
// Local development uses Vite's /api proxy to Express (localhost:5000).
// Set VITE_API_URL to an absolute backend URL only when deploying separately.
const API_BASE = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '');
const TOKEN_KEY = 'justfriends_admin_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY) || '';
export const saveToken = token => token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

export async function api(path, options = {}) {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
  const token = getToken();
  if (token && !headers.Authorization) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (error) {
    const isLocalProxy = API_BASE.startsWith('/');
    const hint = isLocalProxy
      ? 'Pastikan backend Express berjalan di http://localhost:5000 dan frontend memakai Vite (npm run dev).'
      : `Periksa backend ${API_BASE}, CORS, dan koneksi jaringan.`;
    throw new Error(`Tidak dapat menghubungi backend. ${hint}`);
  }
  let payload;
  try { payload = await response.json(); } catch { payload = {}; }
  if (!response.ok || payload.status === 'failed') {
    if (response.status === 401 && path !== '/admin/login') saveToken('');
    throw new Error(payload.message || `Request gagal (${response.status})`);
  }
  return payload.data ?? payload;
}

export const apiUrl = API_BASE;
