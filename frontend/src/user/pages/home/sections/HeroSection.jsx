// Hero: carousel botol (Figma: Section / Hero).
import { useEffect, useState } from 'react';
import { CONFIG } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { money } from '@/lib/format';
import { waLink } from '@/lib/whatsapp';
import { navigate } from '@/router/router';
import { Bottle } from '@/user/components/Bottle';

const HERO_IDS = ['mangga', 'alpukat', 'jambu'];
const SHORT = { mangga: 'Mangga', alpukat: 'Alpukat', jambu: 'Jambu' };

export default function HeroSection({ menu }) {
  const list = HERO_IDS.map(id => menu.find(p => p.id === id)).filter(Boolean);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || list.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => { if (!document.hidden) setI(x => (x + 1) % list.length); }, 6000);
    return () => clearInterval(t);
  }, [paused, list.length]);
  if (!list.length) return null;
  const at = k => list[(i + k) % list.length];
  const p = at(0);
  const go = d => setI(x => (x + d + list.length) % list.length);
  return (
    <section className="hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <img className="heroHill" src="/assets/hero/cream-hill.svg" alt="" aria-hidden="true" />
      <span className="heroWord" aria-hidden="true">SEGER</span>
      <div className="wrap heroGrid">
        <div className="heroText">
          <span className="chipLight">100% buah asli · bisa tanpa gula</span>
          <h1>Seger Asli<br /><em>Tiap Tegukan.</em></h1>
          <p>Jus buah asli yang baru kami racik setelah kamu pesan. Mangga, alpukat, jambu, sampai buah naga, semua tanpa pengawet.</p>
          <div className="btnRow">
            <button className="btn btn-accent" onClick={() => navigate(ROUTES.order)}>Pesan Pre-Order</button>
            <button className="btn btn-primary" onClick={() => navigate(ROUTES.menu)}>Lihat Menu</button>
          </div>
        </div>
        <div className="heroStage">
          <div className="variantPicker" role="group" aria-label="Pilih varian">
            {list.map((v, k) => (
              <button key={v.id} className={k === i ? 'on' : ''} aria-pressed={k === i} onClick={() => setI(k)}>{SHORT[v.id]}</button>
            ))}
          </div>
          <img className="heroGlow" src="/assets/hero/glow.svg" alt="" aria-hidden="true" />
          {list.length > 2 && <Bottle id={at(2).id} className="heroBottle far" key={'f' + at(2).id} />}
          {list.length > 1 && <Bottle id={at(1).id} className="heroBottle side" key={'s' + at(1).id} />}
          <img className="heroShadow" src="/assets/hero/shadow.svg" alt="" aria-hidden="true" />
          <Bottle id={p.id} className="heroBottle main" key={'m' + p.id} alt={`Botol ${p.name}`} />
        </div>
      </div>
      <div className="wrap heroBar">
        <div className="nowShowing">
          <img src="/assets/hero/fruit-dots.svg" width="122" height="38" alt="" aria-hidden="true" />
          <div aria-live="polite">
            <strong>{p.name} · {money(p.price)}</strong>
            <small>{p.best ? 'Paling sering dipesan pelanggan' : p.desc.split('.')[0]}</small>
          </div>
        </div>
        <div className="heroArrows">
          <button onClick={() => go(-1)} aria-label="Varian sebelumnya"><img src="/assets/hero/arrow-prev.svg" width="52" height="52" alt="" /></button>
          <button onClick={() => go(1)} aria-label="Varian berikutnya"><img src="/assets/hero/arrow-next.svg" width="52" height="52" alt="" /></button>
        </div>
        <div className="socials">
          <a href={`https://instagram.com/${CONFIG.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram">IG</a>
          <a href={`https://tiktok.com/@${CONFIG.tiktok}`} target="_blank" rel="noreferrer" aria-label="TikTok">TT</a>
          <a href={waLink('Halo Just Friends!')} target="_blank" rel="noreferrer" aria-label="WhatsApp">WA</a>
          <span>@{CONFIG.instagram}</span>
        </div>
      </div>
    </section>
  );
}
