// Ilustrasi botol SVG untuk varian yang belum punya foto.

export function BottleArt({ colors = ['#9cc24f', '#5a3825'], label = 'JF' }) {
  const id = 'g' + colors.join('').replace(/#/g, '');
  return (
    <svg viewBox="0 0 200 250" className="bottleArt" role="img" aria-label="Ilustrasi botol Avocado Choco Melt">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={colors[0]} /><stop offset="1" stopColor={colors[1]} /></linearGradient>
        <clipPath id={id + 'c'}><path d="M78 52h44v22c0 10 24 22 24 48v96a14 14 0 0 1-14 14H68a14 14 0 0 1-14-14v-96c0-26 24-38 24-48z" /></clipPath>
      </defs>
      <ellipse cx="100" cy="236" rx="62" ry="8" fill="#00000020" />
      <rect x="82" y="30" width="36" height="22" rx="5" fill="#fff" stroke="#e5dcc3" />
      <g clipPath={`url(#${id}c)`}>
        <rect x="40" y="40" width="120" height="210" fill="#ffffff90" />
        <path d="M40 100q30-14 60 0t60 0v150H40z" fill={`url(#${id})`} />
      </g>
      <path d="M78 52h44v22c0 10 24 22 24 48v96a14 14 0 0 1-14 14H68a14 14 0 0 1-14-14v-96c0-26 24-38 24-48z" fill="none" stroke="#ffffffcc" strokeWidth="3" />
      <circle cx="100" cy="162" r="28" fill="#fff" opacity=".92" />
      <text x="100" y="170" textAnchor="middle" fontFamily="Lilita One, cursive" fontSize="22" fill="#1d6b35">{label}</text>
    </svg>
  );
}
