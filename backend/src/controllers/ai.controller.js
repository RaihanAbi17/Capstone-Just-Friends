const aiService = require('../services/ai.service');
const { ok, fail } = require('../middleware');

async function recommendProducts(req, res) {
  const body = req.body || {};
  const jumlahOrang = body.jumlahOrang ?? body.jumlah_orang ?? body.guests ?? 1;
  const jenisAcara = body.jenisAcara ?? body.jenis_acara ?? '';
  const rawTaste = body.preferensiRasa ?? body.preferensi_rasa ?? body.tastes ?? '';
  const preferensiRasa = [Array.isArray(rawTaste) ? rawTaste.join(' ') : String(rawTaste || ''), String(body.query || '')].filter(Boolean).join(' ');
  const kadarGula = body.kadarGula ?? body.kadar_gula ?? null;
  if (!Number.isInteger(Number(jumlahOrang)) || Number(jumlahOrang) < 1 || Number(jumlahOrang) > 1000) {
    return fail(res, 400, 'Jumlah orang harus berupa angka 1 sampai 1000');
  }
  if (typeof jenisAcara !== 'string' || jenisAcara.length > 50) return fail(res, 400, 'Jenis acara tidak valid');
  if (!(typeof preferensiRasa === 'string' || (Array.isArray(preferensiRasa) && preferensiRasa.every(x => typeof x === 'string')))) {
    return fail(res, 400, 'Preferensi rasa tidak valid');
  }
  if (kadarGula !== null && !['normal', 'kurang_manis', 'tanpa_gula_tambahan'].includes(kadarGula)) {
    return fail(res, 400, 'Kadar gula tidak valid');
  }
  const result = await aiService.recommendVariant({ jumlahOrang: Number(jumlahOrang), jenisAcara, preferensiRasa, kadarGula });
  const recommendations = (result.rekomendasi || []).map(item => ({
    id: item.id === 'buah_naga' ? 'buah-naga' : item.id === 'pink_mango' ? 'pinky-mango' : item.id === 'avocado_choco_melt' ? 'avocado-choco-melt' : item.id,
    name: item.nama, description: (item.alasan || []).join('; '), price: item.harga,
    available: true, best: Boolean(item.best_seller), match: Math.max(0, Math.min(100, Math.round(Number(item.skor || 0) * 20))),
    matchedTastes: result.input?.tag_terdeteksi || [],
  }));
  return ok(res, { recommendations, ai: result, method: 'python-fastapi-ai-recommender' });
}

async function recommendBulkOrder(req, res) {
  const { guests, jumlah_tamu, budget, tastes = [], note = '', jenisAcara = 'lainnya', jenis_acara } = req.body || {};
  const guestCount = Number(guests ?? jumlah_tamu);
  if (!Number.isInteger(guestCount) || guestCount < 20 || guestCount > 100000) return fail(res, 400, 'Bulk order hanya tersedia untuk minimal 20 tamu');
  if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) return fail(res, 400, 'Budget harus berupa angka lebih dari nol');
  if (!Array.isArray(tastes) || tastes.some(value => typeof value !== 'string')) return fail(res, 400, 'Preferensi rasa harus berupa array teks');
  if (typeof note !== 'string' || note.length > 500) return fail(res, 400, 'Catatan maksimal 500 karakter');
  const result = await aiService.recommendBulk({ guests: guestCount, budget: Number(budget), tastes, note, jenisAcara: jenis_acara || jenisAcara });
  const idByName = { 'mangga': 'mangga', 'alpukat': 'alpukat', 'jambu': 'jambu', 'buah naga': 'buah-naga', 'melon': 'melon', 'avocado choco melt': 'avocado-choco-melt', 'pinky mango': 'pinky-mango' };
  const items = (result.paket || []).map(item => ({
    id: idByName[String(item.varian || '').toLowerCase()] || String(item.varian || '').toLowerCase().replaceAll(' ', '-'),
    name: item.varian, quantity: item.jumlah, price: item.harga_satuan, subtotal: item.subtotal,
  }));
  const reasons = [...(result.catatan || [])];
  if (result.dalam_budget) reasons.unshift('Paket disusun agar sesuai dengan batas budget.');
  return ok(res, {
    items, guests: result.input?.jumlah_tamu ?? guestCount, budget: Number(budget),
    bottles: result.total_botol, total: result.total_harga, remaining: result.sisa_budget,
    short: !result.dalam_budget, reasons, ai: result, method: 'python-fastapi-ai-bulkorder',
  });
}

module.exports = { recommendProducts, recommendBulkOrder };
