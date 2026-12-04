// Botol tanpa latar: foto asli + mask siluet dari Figma (CSS mask-image).

export const BOTTLES = {
  mangga: { photo: '/assets/hero/mangga-photo.png', mask: '/assets/hero/mangga-mask.svg', ratio: '248.75 / 675', size: '97.09% 99.03%', pos: '51.74% 95.25%' },
  alpukat: { photo: '/assets/hero/alpukat-photo.png', mask: '/assets/hero/alpukat-mask.svg', ratio: '163.52 / 448', size: '96.97% 96.91%', pos: '45.27% 100%' },
  jambu: { photo: '/assets/hero/jambu-photo.png', mask: '/assets/hero/jambu-mask.svg', ratio: '113.04 / 288', size: '94.58% 96.96%', pos: '46.97% 54.78%' }
};
export function Bottle({ id, className = '', style, alt = '' }) {
  const b = BOTTLES[id];
  if (!b) return null;
  const mask = { WebkitMaskImage: `url(${b.mask})`, maskImage: `url(${b.mask})`, WebkitMaskSize: b.size, maskSize: b.size, WebkitMaskPosition: b.pos, maskPosition: b.pos };
  return (
    <div className={`bottle ${className}`} style={{ aspectRatio: b.ratio, ...style }} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <img src={b.photo} alt="" style={mask} />
    </div>
  );
}
