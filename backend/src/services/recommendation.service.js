const normalize = value => String(value ?? '').trim().toLocaleLowerCase('id-ID');

/** Rekomendasi transparan berbasis kecocokan tag produk (rule-based). */
function buildRecommendations(products, { tastes = [], query = '' } = {}) {
  const selectedTastes = [...new Set(tastes.map(normalize).filter(Boolean))];
  const keyword = normalize(query);

  return products
    .filter(product => product.is_available)
    .map(product => {
      const tags = (product.tags || []).map(normalize);
      const matchedTastes = selectedTastes.filter(taste => tags.includes(taste));
      const searchableText = normalize([
        product.name,
        product.description,
        ...(product.tags || []),
      ].join(' '));

      return {
        product,
        score: selectedTastes.length ? matchedTastes.length / selectedTastes.length : 0,
        matchedTastes,
        matchPercentage: selectedTastes.length
          ? Math.round((matchedTastes.length / selectedTastes.length) * 100)
          : null,
        keywordMatched: !keyword || searchableText.includes(keyword),
      };
    })
    .filter(item => item.keywordMatched)
    .filter(item => selectedTastes.length === 0 || item.matchedTastes.length > 0)
    .sort((a, b) =>
      b.score - a.score ||
      Number(b.product.is_available) - Number(a.product.is_available) ||
      Number(b.product.is_best) - Number(a.product.is_best) ||
      a.product.price - b.product.price
    )
    .map(({ product, matchPercentage, matchedTastes }) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      img: product.img,
      tags: product.tags || [],
      best: product.is_best,
      available: product.is_available,
      match: matchPercentage,
      matchedTastes,
    }));
}

async function recommend({ tastes, query }) {
  const result = await require('../db').query(
    `SELECT id, name, description, price, image_url AS img, tags,
            is_best, is_available
       FROM products
      WHERE is_available = TRUE
      ORDER BY sort_order, id`
  );
  return buildRecommendations(result.rows, { tastes, query });
}

module.exports = { buildRecommendations, recommend };
