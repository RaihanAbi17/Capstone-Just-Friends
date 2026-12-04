// Fun fact buah.
import { FUN_FACTS } from '@/data/content';

export default function FunFactSection() {
  return (
    <section className="fun" id="fun">
      <img className="scallop" src="/assets/deco/scallop-mangga-top.svg" alt="" aria-hidden="true" />
      <div className="funBand">
        <div className="wrap">
          <div className="sectionHead stack center-head"><span className="eyebrow eyebrow-green">Biar makin pintar</span><h2>Fun Fact Buah</h2></div>
          <div className="grid3">
            {FUN_FACTS.map((f, k) => (
              <article className={`funCard r${k + 1}`} key={f.title}>
                <img src={f.img} alt={f.title} loading="lazy" />
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
      <img className="scallop" src="/assets/deco/scallop-mangga-bottom.svg" alt="" aria-hidden="true" />
    </section>
  );
}
