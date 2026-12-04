// Rekomendasi varian berdasarkan rasa dan kata kunci (berbasis aturan).

export function recommend(menu, tastes, query = '') {
  const q = query.trim().toLowerCase();
  return menu
    .map(p => {
      const hit = tastes.filter(t => p.tags.includes(t)).length;
      const text = (p.name + ' ' + p.desc + ' ' + p.tags.join(' ')).toLowerCase();
      return { p, hit, match: tastes.length ? Math.round((hit / tastes.length) * 100) : null, textOk: !q || text.includes(q) };
    })
    .filter(r => r.textOk && (!tastes.length || r.hit > 0))
    .sort((a, b) => b.hit - a.hit || Number(b.p.available) - Number(a.p.available) || Number(!!b.p.best) - Number(!!a.p.best));
}
