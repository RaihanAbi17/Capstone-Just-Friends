// Asisten Paket AI: isi data acara -> AI menghitung -> hasil rekomendasi.
import { useEffect, useState } from 'react';
import { ArrowRight, Check, AlertTriangle, Minus, Plus } from 'lucide-react';
import { CONFIG } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { EVENTS, TASTES } from '@/data/products';
import { money } from '@/lib/format';
import { api } from '@/lib/api';
import { navigate } from '@/router/router';
import { useMenu, setCart } from '@/store';
import { toast } from '@/components/Toaster';
import { Bottle, BOTTLES } from '@/user/components/Bottle';
import { ProductImage } from '@/user/components/ProductImage';

const Sparkle = ({ size = 22 }) => <img src="/assets/deco/ai-sparkle.svg" width={size} height={size} alt="" />;

const INTRO = {
  input: ['Ceritain Acaramu,', 'AI yang Hitung.', 'Isi beberapa data singkat. Asisten AI Just Friends bakal kasih saran varian dan jumlah botol yang pas dengan budget.'],
  thinking: ['Sebentar Ya,', 'AI Lagi Ngeracik.', 'Asisten AI sedang mencocokkan jumlah tamu, budget, dan selera rasamu dengan menu Just Friends.'],
  result: ['Ini Dia Paket', null, 'Saran dari AI berdasarkan data acaramu. Kamu bisa langsung pakai, atau hitung ulang kalau mau ubah sesuatu.']
};
const STAGES = ['input', 'thinking', 'result'];
const CHECK_STEPS = 4; // jumlah baris checklist saat "AI menghitung"
const STAGE_LABEL = ['Isi data acara', 'AI menghitung', 'Hasil rekomendasi'];

function Progress({ stage }) {
  const at = STAGES.indexOf(stage);
  return (
    <ol className="aiSteps">
      {STAGE_LABEL.map((l, k) => (
        <li key={l} className={k <= at ? 'on' : ''} aria-current={k === at ? 'step' : undefined}>
          <span>{k < at ? '✓' : k + 1}</span>{l}
        </li>
      ))}
    </ol>
  );
}

export default function BulkPage() {
  const menu = useMenu();
  const initialGuests = CONFIG.bulkMinBottles;
  const [f, setF] = useState({ guests: initialGuests, event: 'Arisan', budget: 600000, tastes: ['Manis', 'Segar'], note: '' });
  const [guestInput, setGuestInput] = useState(String(initialGuests));
  const [plan, setPlan] = useState(null);
  const [stage, setStage] = useState('input');
  const [tick, setTick] = useState(0);
  const [requesting, setRequesting] = useState(false);
  const toggle = t => setF(s => ({ ...s, tastes: s.tastes.includes(t) ? s.tastes.filter(x => x !== t) : [...s.tastes, t] }));
  const normalizeGuests = value => {
    const parsed = Number.parseInt(value, 10);
    const guests = Math.max(0, Math.min(9999, Number.isFinite(parsed) ? parsed : 0));
    setGuestInput(String(guests));
    setF(s => ({ ...s, guests }));
  };
  const stepGuests = delta => normalizeGuests(String(Math.max(0, (Number.parseInt(guestInput, 10) || 0) + delta)));
  const guestCount = Number.parseInt(guestInput, 10);
  const belowMinimum = !Number.isFinite(guestCount) || guestCount < CONFIG.bulkMinBottles;

  const checklist = [
    `Membaca data acara: ${f.event.toLowerCase()}, ${f.guests} tamu`,
    `Mencocokkan dengan budget ${money(f.budget)}`,
    `Memilih varian sesuai selera ${f.tastes.length ? f.tastes.join(' & ').toLowerCase() : 'semua rasa'}`,
    'Menyusun jumlah botol per varian'
  ];

  // Animasi langkah "AI menghitung", lalu tampilkan hasil perencana paket.
  useEffect(() => {
    if (stage !== 'thinking' || requesting) return;
    if (tick >= CHECK_STEPS) { setStage('result'); return; }
    const t = setTimeout(() => setTick(x => x + 1), 450);
    return () => clearTimeout(t);
  }, [stage, tick, requesting]);

  const run = async e => {
    e.preventDefault();
    const parsedGuests = Number.parseInt(guestInput, 10);
    if (!Number.isFinite(parsedGuests) || parsedGuests < CONFIG.bulkMinBottles) {
      toast(`Bulk order minimal ${CONFIG.bulkMinBottles} tamu. Tambahkan jumlah tamu terlebih dahulu.`);
      setStage('input');
      return;
    }
    const guests = Math.min(9999, parsedGuests);
    normalizeGuests(String(guests));
    setStage('thinking');
    setTick(0);
    setRequesting(true);
    try {
      const result = await api('/ai/bulk-recommend', {
        method: 'POST',
        body: JSON.stringify({ guests, budget: Number(f.budget), tastes: f.tastes, note: f.note, jenisAcara: f.event }),
      });
      const items = (result.items || []).map(item => ({
        p: menu.find(product => product.id === item.id) || { ...item, desc: '' },
        n: item.quantity,
      }));
      setPlan({ ...result, items, event: f.event, tastes: f.tastes });
      setRequesting(false);
    } catch (error) {
      setRequesting(false);
      setStage('input');
      toast(error.message || 'Rekomendasi bulk order gagal dihitung');
      return;
    }
  };
  const useInForm = () => {
    setCart(Object.fromEntries(plan.items.map(i => [i.p.id, i.n])));
    toast('Paket dimasukkan ke formulir');
    navigate(ROUTES.order);
  };

  const [l1, l2, lead] = INTRO[stage];
  const eventWord = plan?.event === 'Lainnya' ? 'Acara' : plan?.event;

  return (
    <main className="greenPage bulkPage">
      <div className="wrap bulkGrid">
        <div className="aiIntro">
          <span className="aiTag">Asisten Paket AI</span>
          <h1>{l1}<br />{l2 || `Pas Buat ${eventWord}mu!`}</h1>
          <p>{lead}</p>
          <Progress stage={stage} />
          <p className="aiNote">Asumsi: 1 botol per tamu, minimum bulk order {CONFIG.bulkMinBottles} botol. Harga dan stok dikonfirmasi admin lewat WhatsApp.</p>
        </div>

        <div className="aiCol" aria-live="polite">
          {stage === 'input' && (
            <form className="aiCard" onSubmit={run}>
              <div className="aiCardHead"><span className="aiAvatar sm"><Sparkle /></span><h2>Data acara</h2></div>
              <div className="fld">Jumlah tamu *
                <div className="guestStep">
                  <button type="button" onClick={() => stepGuests(-1)} aria-label="Kurangi tamu"><Minus size={20} /></button>
                  <label className="guestVal"><input type="number" min="0" max="9999" inputMode="numeric" value={guestInput} onChange={e => { const value = e.target.value.replace(/[^0-9]/g, ''); setGuestInput(value); setF(s => ({ ...s, guests: Number.parseInt(value, 10) || 0 })); }} onBlur={() => normalizeGuests(guestInput)} aria-label="Jumlah tamu" /> orang</label>
                  <button type="button" onClick={() => stepGuests(1)} aria-label="Tambah tamu"><Plus size={20} /></button>
                </div>
                <small>Minimal {CONFIG.bulkMinBottles} tamu / botol</small>
                {belowMinimum && <p className="bulkMinWarning" role="alert"><AlertTriangle size={15} /> Bulk order hanya dapat digunakan untuk minimal {CONFIG.bulkMinBottles} tamu. Tambahkan {Math.max(0, CONFIG.bulkMinBottles - (Number.isFinite(guestCount) ? guestCount : 0))} tamu lagi.</p>}
              </div>
              <div className="fld">Jenis acara *
                <div className="chips">{EVENTS.map(x => <button type="button" key={x} className={f.event === x ? 'on' : ''} aria-pressed={f.event === x} onClick={() => setF({ ...f, event: x })}>{x}</button>)}</div>
              </div>
              <label className="fld"><span className="fldRow">Budget * <b className="rangeVal">{money(f.budget)}</b></span>
                <input type="range" min="100000" max="3000000" step="50000" value={f.budget} onChange={e => setF({ ...f, budget: +e.target.value })}
                  style={{ '--fill': `${((f.budget - 100000) / 2900000) * 100}%` }} />
                <span className="rangeLabels"><span>Rp100rb</span><span>Rp3jt</span></span>
              </label>
              <div className="fld">Preferensi rasa (boleh lebih dari satu)
                <div className="chips">{TASTES.map(x => <button type="button" key={x} className={f.tastes.includes(x) ? 'on' : ''} aria-pressed={f.tastes.includes(x)} onClick={() => toggle(x)}>{x}</button>)}</div>
              </div>
              <label className="fld">Catatan untuk AI (opsional)
                <textarea rows="2" placeholder="Contoh: ada tamu yang nggak boleh terlalu manis" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
              </label>
              <button className="btn btn-accent full" type="submit" disabled={belowMinimum}>Hitung Rekomendasi</button>
            </form>
          )}

          {stage === 'thinking' && (
            <div className="aiCard thinking">
              <span className="aiAvatar lg"><Sparkle size={60} /></span>
              <h2>AI lagi ngeracik saranmu…</h2>
              <div className="progressBar"><span style={{ width: `${Math.min(100, ((tick + 0.5) / checklist.length) * 100)}%` }} /></div>
              <ul className="checklist">
                {checklist.map((c, k) => (
                  <li key={c} className={k < tick ? 'done' : k === tick ? 'busy' : ''}><span>{k < tick ? '✓' : k === tick ? '…' : ''}</span>{c}</li>
                ))}
              </ul>
              <div className="bottlePreview" aria-hidden="true">
                <Bottle id="jambu" style={{ height: 168 }} />
                <Bottle id="mangga" style={{ height: 194 }} />
                <Bottle id="alpukat" style={{ height: 168 }} />
              </div>
            </div>
          )}

          {stage === 'result' && plan && (
            <div className="aiCard">
              <div className="aiCardHead">
                <span className="aiAvatar sm"><Sparkle /></span>
                <div className="grow"><h2>Paket {plan.event} · {plan.guests} tamu</h2><small>{plan.tastes.join(' & ') || 'Semua rasa'} · budget {money(plan.budget)}</small></div>
                <span className={`statusPill ${plan.short ? 'warn' : 'ok'}`}>{plan.short ? <AlertTriangle size={13} /> : <Check size={13} />} {plan.short ? 'Budget kurang' : 'Sesuai budget'}</span>
              </div>
              <div className="recCards">
                {plan.items.map(i => (
                  <div className="recCard" key={i.p.id}>
                    <div className="recStage">
                      <span className="recBackdrop" style={{ background: i.p.accent }} />
                      {BOTTLES[i.p.id] ? <Bottle id={i.p.id} className="recBottle" /> : <span className="recThumb"><ProductImage p={i.p} /></span>}
                    </div>
                    <h3>{i.p.name}</h3>
                    <b>{i.n} botol</b>
                    <small>{money(i.n * i.p.price)}</small>
                  </div>
                ))}
              </div>
              <div className="budgetMeter">
                <div className="fldRow"><b>Estimasi total · {plan.bottles} botol</b><strong>{money(plan.total)}</strong></div>
                <div className="meter"><span className={plan.short ? 'warn' : ''} style={{ width: `${Math.min(100, (plan.total / plan.budget) * 100)}%` }} /></div>
                <small>{money(plan.total)} dari budget {money(plan.budget)} · sisa {money(Math.max(0, plan.remaining))}</small>
              </div>
              <div className="aiReason"><strong>Kenapa paket ini?</strong><ul>{plan.reasons.map(r => <li key={r}>{r}</li>)}</ul></div>
              <div className="btnRow tight">
                <button className="btn btn-primary" onClick={useInForm}>Pakai di formulir <ArrowRight size={16} /></button>
                <button className="btn btn-secondary" onClick={() => { setPlan(null); setStage('input'); }}>Hitung ulang</button>
              </div>
              <small className="disclaimer">Saran dari AI, bukan harga final. Harga &amp; stok dikonfirmasi admin lewat WhatsApp.</small>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
