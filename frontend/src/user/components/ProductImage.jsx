import { useState } from 'react';
import { BottleArt } from './BottleArt';

export function ProductImage({ p }) {
  const [broken, setBroken] = useState(false);
  // Jika file foto belum ada / gagal dimuat, tampilkan ilustrasi botol sebagai cadangan.
  return p.img && !broken
    ? <img src={p.img} alt={p.name} loading="lazy" onError={() => setBroken(true)} />
    : <div className="artWrap" style={{ background: `linear-gradient(160deg,#f4f8f1,${p.art?.[0] || '#ddd'}55)` }}><BottleArt colors={p.art} /></div>;
}
