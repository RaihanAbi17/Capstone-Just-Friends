const recommendationService = require('../services/recommendation.service');
const bulkService = require('../services/bulk.service');
const { ok, fail } = require('../middleware');

async function recommendProducts(req, res) {
  const { tastes = [], query = '' } = req.body || {};
  if (!Array.isArray(tastes) || tastes.some(value => typeof value !== 'string')) {
    return fail(res, 400, 'Preferensi rasa harus berupa array teks');
  }
  if (typeof query !== 'string' || query.length > 100) {
    return fail(res, 400, 'Kata pencarian tidak valid (maksimal 100 karakter)');
  }
  const products = await recommendationService.recommend({ tastes, query });
  return ok(res, { recommendations: products, method: 'rule-based' });
}

async function recommendBulkOrder(req, res) {
  const { guests, budget, tastes = [], note = '' } = req.body || {};
  if (!Number.isInteger(Number(guests)) || Number(guests) < 1 || Number(guests) > 9999) {
    return fail(res, 400, 'Jumlah tamu harus berupa angka 1 sampai 9999');
  }
  if (!Number.isFinite(Number(budget)) || Number(budget) < 0) {
    return fail(res, 400, 'Budget harus berupa angka nol atau lebih');
  }
  if (!Array.isArray(tastes) || tastes.some(value => typeof value !== 'string')) {
    return fail(res, 400, 'Preferensi rasa harus berupa array teks');
  }
  if (typeof note !== 'string' || note.length > 500) {
    return fail(res, 400, 'Catatan maksimal 500 karakter');
  }
  const plan = await bulkService.recommendBulk({ guests: Number(guests), budget: Number(budget), tastes, note });
  return ok(res, { ...plan, method: 'rule-based-optimization' });
}

module.exports = { recommendProducts, recommendBulkOrder };
