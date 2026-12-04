// Beranda: susunan section sesuai Figma "Design User".
import { useMenu, useStore } from '@/store';
import { BoothBanner } from '@/user/layout/BoothBanner';
import HeroSection from './sections/HeroSection';
import WhySection from './sections/WhySection';
import MenuSection from './sections/MenuSection';
import ComingSoonSection from './sections/ComingSoonSection';
import BulkSection from './sections/BulkSection';
import StepsSection from './sections/StepsSection';
import FunFactSection from './sections/FunFactSection';
import CreditsSection from './sections/CreditsSection';

export default function HomePage() {
  const menu = useMenu();
  const { info } = useStore();
  return (
    <main>
      <HeroSection menu={menu} />
      <BoothBanner />
      <WhySection />
      <MenuSection menu={menu} />
      <ComingSoonSection menu={menu} />
      <BulkSection menu={menu} info={info} />
      <StepsSection info={info} />
      <FunFactSection />
      <CreditsSection />
    </main>
  );
}
