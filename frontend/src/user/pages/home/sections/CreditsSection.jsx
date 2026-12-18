// Credits: mitra UMKM, tim capstone, dan sumber aset.
import { TEAM, PARTNER } from '@/data/content';

const ROLE_TONE = { 'Fullstack Developer': 'warn', 'AI Engineer': 'soft', 'Data Scientist': 'info' };
const AVATAR_TONE = ['mangga', 'jambu', 'alpukat', 'mint', 'melon', 'mangga'];
const INITIALS = { 'Sandi Ardi Prayitno': 'SP' }; // mengikuti Figma
const initials = n => INITIALS[n] || n.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();

export default function CreditsSection() {
  return (
    <section className="section credits" id="credits">
      <div className="wrap">
        <div className="sectionHead">
          <div><span className="eyebrow">Credits</span><h2>Di Balik Segarnya<br />Just Friends.</h2></div>
          <p>Website ini dibuat oleh tim capstone A26-CS235 untuk program Asah 2026 led by Dicoding supported by GoTo, bersama pemilik usaha Just Friends.</p>
        </div>
        <div className="creditsBody">
          <div className="partnerCard">
            <span className="eyebrow eyebrow-mangga">Mitra UMKM</span>
            <span className="avatar xl mangga">{PARTNER.initials}</span>
            <h3>{PARTNER.name}</h3>
            <strong>{PARTNER.role}</strong>
            <p>{PARTNER.note}</p>
          </div>
          <div className="team">
            <div className="teamHead"><h3>Tim Capstone A26-CS235</h3><span className="programTag">Asah 2026 · Dicoding × GoTo</span></div>
            <div className="teamGrid">
              {TEAM.map(([n, r], k) => (
                <div className="member" key={n}>
                  <span className={`avatar ${AVATAR_TONE[k % AVATAR_TONE.length]}`}>{initials(n)}</span>
                  <div><b>{n}</b><span className={`rolePill ${ROLE_TONE[r] || 'soft'}`}>{r}</span></div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="assetCredits">
          {[['Logo & foto produk', 'Just Friends'], ['Data penjualan', 'Rekap pre-order Just Friends'], ['Font', 'Lilita One & Nunito (Google Fonts)'], ['Ikon', 'Lucide Icons']].map(([k, v]) => (
            <div key={k}><small>{k}</small><b>{v}</b></div>
          ))}
        </div>
      </div>
    </section>
  );
}
