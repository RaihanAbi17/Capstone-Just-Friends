// Tautan Google Maps dan peta OpenStreetMap untuk lokasi stan.

export function boothMapUrl(b) {
  if (b.mapsUrl && /^https?:\/\//i.test(b.mapsUrl.trim())) return b.mapsUrl.trim();
  if (b.lat != null && b.lng != null) return `https://www.google.com/maps?q=${b.lat},${b.lng}`;
  if (b.address) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`;
  return null;
}
export function osmEmbed(lat, lng) {
  const dx = 0.004, dy = 0.003;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - dx}%2C${lat - dy}%2C${lng + dx}%2C${lat + dy}&layer=mapnik&marker=${lat}%2C${lng}`;
}
