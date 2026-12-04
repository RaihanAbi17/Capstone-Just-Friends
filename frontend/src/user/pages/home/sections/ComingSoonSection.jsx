// Varian yang belum tersedia (segera hadir).
import { money } from '@/lib/format';
import { NotifyButton } from '@/user/components/NotifyButton';
import { ProductImage } from '@/user/components/ProductImage';

export default function ComingSoonSection({ menu }) {
  const soon = menu.filter(p => !p.available);
  return (
    <>
      {soon.map(p => (
        <section className="section section-tight" key={p.id}>
          <div className="wrap">
            <div className="soon">
              <div className="soonArt"><ProductImage p={p} /></div>
              <div className="soonText">
                <span className="eyebrow">Segera hadir</span>
                <h2>{p.name}</h2>
                <p>{p.desc}</p>
                <div className="tagRow">{p.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>
                <div className="soonFoot"><strong className="price">{money(p.price)}<small>/botol</small></strong><NotifyButton p={p} /></div>
              </div>
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
