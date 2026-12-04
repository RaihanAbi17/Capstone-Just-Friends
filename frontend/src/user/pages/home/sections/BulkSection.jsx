// Bulk order + kartu asisten paket AI (contoh nyata dari perencana bulk).
import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { money } from '@/lib/format';
import { planBulk } from '@/lib/bulkPlanner';
import { navigate } from '@/router/router';
import { setCart } from '@/store';
import { toast } from '@/components/Toaster';
import { Bottle } from '@/user/components/Bottle';

const DEMO = { guests: 50, budget: 600000, tastes: ['Manis', 'Segar'], note: '' };
function AssistantCard({ menu }) {
  const plan = useMemo(() => planBulk(DEMO, menu), [menu]);
  if (!plan) return null;
  const usePlan = () => {
    setCart(Object.fromEntries(plan.items.map(i => [i.p.id, i.n])));
    toast('Paket dimasukkan ke formulir');
    navigate(ROUTES.order);
  };
  return (
    <div className="assistant">
      <div className="assistantHead">
        <span className="aiAvatar"><img src="/assets/deco/ai-sparkle.svg" width="24" height="24" alt="" /></span>
        <div className="grow"><strong>Asisten Paket Just Friends</strong><small><i className="onlineDot" /> Siap bantu hitung pesananmu</small></div>
        <span className="aiBadge">AI</span>
      </div>
      <div className="bubble ai">Halo! Ceritain acaramu, nanti aku hitungin jus yang pas.</div>
      <div className="bubble me">Arisan {DEMO.guests} orang, budget Rp{DEMO.budget / 1000} ribu. Maunya yang manis &amp; segar.</div>
      <div className="bubble ai">
        <span>Siap! Ini saran paket buat {DEMO.guests} tamu:</span>
        <ul className="recList">
          {plan.items.map(it => (
            <li key={it.p.id}><i style={{ background: it.p.accent }} /><b>{it.p.name}</b><span>{it.n} botol</span><b className="push">{money(it.n * it.p.price)}</b></li>
          ))}
        </ul>
        <div className="recTotal"><b>Estimasi total</b><strong>{money(plan.total)}</strong></div>
        <p className="recWhy">{plan.reasons[0]} {plan.remaining > 0 ? `Masih sisa ${money(plan.remaining)} dari budget.` : ''}</p>
      </div>
      <div className="btnRow tight">
        <button className="btn btn-primary" onClick={usePlan}>Pakai saran ini <ArrowRight size={16} /></button>
        <button className="btn btn-secondary" onClick={() => navigate(ROUTES.bulk)}>Ubah data</button>
      </div>
      <small className="disclaimer">Saran dari AI, bukan harga final. Kamu tetap bisa ubah sebelum kirim pesanan.</small>
    </div>
  );
}

export default function BulkSection({ menu, info }) {
  return (
    <>
      <div className="hill toGreen" aria-hidden="true"><img src="/assets/deco/hill-green-b.svg" alt="" /></div>
      <section className="bulkBand" id="bulk-section">
        <span className="bandWord" aria-hidden="true">PESTA</span>
        <div className="wrap bulkBandIn">
          <div className="bulkCopy">
            <span className="eyebrow eyebrow-mangga">Bulk order · dibantu AI</span>
            <h2>Ada Acara?<br />Biar <em>AI</em> Kami yang<br />Hitung Jusnya.</h2>
            <p>Ceritain jumlah tamu, jenis acara, budget, dan selera rasa. Asisten AI Just Friends langsung kasih saran varian dan jumlah botol yang pas.</p>
            <div className="chipRow">
              <span className="chipLight">Bebas campur varian</span>
              <span className="chipLight">Bisa tanpa gula</span>
              <span className="chipLight">Min. order: {info.bulkMin || '[konfirmasi PIC]'}</span>
            </div>
            <button className="btn btn-accent" onClick={() => navigate(ROUTES.bulk)}>Coba Asisten AI</button>
            <div className="bulkBottles" aria-hidden="true">
              <Bottle id="alpukat" className="tilt t1" />
              <Bottle id="mangga" className="tilt t2" />
              <Bottle id="jambu" className="tilt t3" />
            </div>
          </div>
          <AssistantCard menu={menu} />
        </div>
      </section>
      <div className="hill toCream" aria-hidden="true"><img src="/assets/deco/hill-cream-b.svg" alt="" /></div>
    </>
  );
}
