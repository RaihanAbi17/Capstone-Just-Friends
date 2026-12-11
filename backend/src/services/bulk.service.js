const DEFAULT_MIN_BOTTLES = 20;

function distribute(total, weights) {
  const sum = weights.reduce((acc, value) => acc + value, 0);
  const raw = weights.map(weight => (weight / sum) * total);
  const quantities = raw.map(Math.floor);
  let remaining = total - quantities.reduce((acc, value) => acc + value, 0);

  raw
    .map((value, index) => [value - quantities[index], index])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, index]) => {
      if (remaining > 0) {
        quantities[index] += 1;
        remaining -= 1;
      }
    });
  return quantities;
}

function createBulkPlan({ guests, budget, tastes = [], note = '' }, products, minimum = DEFAULT_MIN_BOTTLES) {
  const guestCount = Math.max(minimum, Math.min(9999, Math.trunc(Number(guests))));
  const maxBudget = Math.trunc(Number(budget));
  if (!Number.isFinite(guestCount) || guestCount < 1) throw Object.assign(new Error('Jumlah tamu tidak valid'), { status: 400 });
  if (!Number.isFinite(maxBudget) || maxBudget < 0) throw Object.assign(new Error('Budget tidak valid'), { status: 400 });

  const available = products.filter(product => product.is_available);
  if (!available.length) throw Object.assign(new Error('Belum ada varian jus yang tersedia'), { status: 409 });

  const normalizedTastes = tastes.map(value => String(value).toLowerCase());
  const lessSweet = /(tidak|nggak|gak|ga|kurang|jangan)\s+(terlalu\s+)?manis|tanpa\s+gula|rendah\s+gula/i.test(note);
  const ranked = available
    .map(product => {
      const tags = (product.tags || []).map(tag => String(tag).toLowerCase());
      let score = normalizedTastes.filter(taste => tags.includes(taste)).length * 2;
      if (product.is_best) score += 1;
      if (lessSweet) score += tags.includes('manis') ? -1 : 1;
      return { product, score };
    })
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);

  const selected = ranked.slice(0, 3).map(item => item.product);
  const quantities = distribute(guestCount, [5, 3, 2].slice(0, selected.length));
  let items = selected.map((product, index) => ({ product, quantity: quantities[index] }));
  const totalCost = () => items.reduce((sum, item) => sum + item.quantity * item.product.price, 0);
  const cheapest = [...available].sort((a, b) => a.price - b.price)[0];
  let adjusted = false;

  while (totalCost() > maxBudget) {
    const mostExpensive = items.filter(item => item.quantity > 0).sort((a, b) => b.product.price - a.product.price)[0];
    if (!mostExpensive || mostExpensive.product.price <= cheapest.price) break;
    mostExpensive.quantity -= 1;
    let cheapItem = items.find(item => item.product.id === cheapest.id);
    if (!cheapItem) {
      cheapItem = { product: cheapest, quantity: 0 };
      items.push(cheapItem);
    }
    cheapItem.quantity += 1;
    adjusted = true;
  }

  let short = false;
  while (totalCost() > maxBudget) {
    const mostExpensive = items.filter(item => item.quantity > 0).sort((a, b) => b.product.price - a.product.price)[0];
    if (!mostExpensive) break;
    mostExpensive.quantity -= 1;
    short = true;
  }

  items = items.filter(item => item.quantity > 0);
  const total = totalCost();
  const bottles = items.reduce((sum, item) => sum + item.quantity, 0);
  const reasons = [];
  const lead = items[0]?.product;
  if (lead) reasons.push(`${lead.name} diprioritaskan karena ${normalizedTastes.some(taste => (lead.tags || []).map(tag => tag.toLowerCase()).includes(taste)) ? 'sesuai dengan preferensi rasa yang dipilih' : 'memiliki skor rekomendasi tertinggi'}.`);
  if (items.length > 1) reasons.push('Kombinasi beberapa varian memberi pilihan rasa yang lebih beragam.');
  if (lessSweet) reasons.push('Catatan agar tidak terlalu manis ikut diperhitungkan.');
  if (adjusted) reasons.push('Jumlah sebagian varian disesuaikan ke produk yang lebih ekonomis agar mendekati budget.');
  if (short) reasons.push(`Budget hanya mencukupi ${bottles} botol dari ${guestCount} tamu.`);

  return {
    items: items.map(item => ({
      id: item.product.id,
      name: item.product.name,
      price: item.product.price,
      img: item.product.img,
      quantity: item.quantity,
      subtotal: item.quantity * item.product.price,
    })),
    total,
    bottles,
    guests: guestCount,
    budget: maxBudget,
    remaining: maxBudget - total,
    adjusted,
    short,
    reasons,
  };
}

async function recommendBulk(input) {
  const db = require('../db');
  const [productsResult, settingsResult] = await Promise.all([
    db.query(`SELECT id, name, price, tags, is_best, is_available, image_url AS img
                FROM products ORDER BY sort_order, id`),
    db.query('SELECT bulk_min_text FROM store_settings WHERE id = TRUE'),
  ]);
  const minText = settingsResult.rows[0]?.bulk_min_text || '';
  const minMatch = minText.match(/(\d+)/);
  const minimum = minMatch ? Number(minMatch[1]) : DEFAULT_MIN_BOTTLES;
  return createBulkPlan(input, productsResult.rows, minimum);
}

module.exports = { createBulkPlan, recommendBulk };
