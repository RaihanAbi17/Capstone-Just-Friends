// Logo wordmark (vektor dari Figma: Logo / Wordmark).
export const Logo = ({ className = '' }) => (
  <img className={`logoImg ${className}`} src="/assets/logo-wordmark.svg" width="158" height="86" alt="Just Friends" />
);

// Logo teks dua baris (dipakai dashboard admin).
export const TextLogo = () => <div className="logo"><span>Just</span><span>Friends</span></div>;
