const RECOMMENDER_URL = (process.env.AI_RECOMMENDER_URL || 'http://localhost:8001').replace(/\/$/, '');
const BULKORDER_URL = (process.env.AI_BULKORDER_URL || 'http://localhost:8002').replace(/\/$/, '');
const ORDER_CHECKER_URL = (process.env.AI_ORDER_CHECKER_URL || 'http://localhost:8003').replace(/\/$/, '');
const API_KEY = process.env.AI_INTERNAL_API_KEY || '';

async function postJson(url, payload, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(API_KEY ? { 'X-API-Key': API_KEY } : {}) },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.detail || data.message || `AI service returned HTTP ${response.status}`);
      error.status = response.status >= 500 ? 502 : response.status;
      throw error;
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw Object.assign(new Error('Layanan AI melewati batas waktu.'), { status: 504 });
    }
    if (error.code === 'ECONNREFUSED' || error.cause?.code === 'ECONNREFUSED' || error.name === 'TypeError') {
      throw Object.assign(new Error('Layanan AI belum tersedia. Pastikan container FastAPI berjalan.'), { status: 503 });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function recommendVariant({ jumlahOrang, jenisAcara = '', preferensiRasa = '', kadarGula = null }) {
  return postJson(`${RECOMMENDER_URL}/api/recommend-variant`, {
    jumlah_orang: Number(jumlahOrang),
    jenis_acara: jenisAcara,
    preferensi_rasa: Array.isArray(preferensiRasa) ? preferensiRasa.join(', ') : String(preferensiRasa || ''),
    kadar_gula: kadarGula || null,
  });
}

async function recommendBulk({ guests, budget, tastes = [], note = '', jenisAcara = 'lainnya' }) {
  const preferensi = [...(Array.isArray(tastes) ? tastes : []), ...(note ? [note] : [])].map(String);
  return postJson(`${BULKORDER_URL}/rekomendasi-paket`, {
    jumlah_tamu: Number(guests),
    jenis_acara: String(jenisAcara || 'lainnya'),
    budget: Number(budget),
    preferensi,
    dengan_penjelasan: true,
  }, 45000);
}

async function checkAllOrders(orders) {
  return postJson(`${ORDER_CHECKER_URL}/api/check-orders`, orders, 45000);
}

module.exports = { recommendVariant, recommendBulk, checkAllOrders };
