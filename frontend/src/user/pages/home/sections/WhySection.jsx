// "Kenapa Just Friends?" dengan pembatas scallop.
import { Droplet, Clock, Leaf, Users } from 'lucide-react';

const WHY = [
  [Droplet, '100% buah asli', 'Tanpa perisa, tanpa pengawet. Rasanya ya rasa buahnya.'],
  [Clock, 'Dibuat setelah dipesan', 'Buah dibeli sesuai pesanan, diracik menjelang waktu antar.'],
  [Leaf, 'Manisnya bisa diatur', 'Mau tanpa gula tambahan? Tinggal tulis di catatan.'],
  [Users, 'Siap buat acara', 'Arisan, kantor, ulang tahun? Bisa pesan banyak sekaligus.']
];

export default function WhySection() {
  return (
    <section className="why">
      <img className="scallop" src="/assets/deco/scallop-dark-top.svg" alt="" aria-hidden="true" />
      <div className="whyBand">
        <div className="wrap">
          <h2>Kenapa Just Friends?</h2>
          <div className="whyGrid">
            {WHY.map(([Icon, t, d]) => (
              <div key={t}><Icon size={40} strokeWidth={1.6} className="whyIcon" /><strong>{t}</strong><p>{d}</p></div>
            ))}
          </div>
        </div>
      </div>
      <img className="scallop" src="/assets/deco/scallop-dark-bottom.svg" alt="" aria-hidden="true" />
    </section>
  );
}
