import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import WhatsAppFAB from '@/components/WhatsAppFAB';
import Hero from '@/sections/Hero';
import Services from '@/sections/Services';
import Materials from '@/sections/Materials';
import Contact from '@/sections/Contact';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { a11yLabels } from '@/data/content';
import { useT } from '@/i18n/LanguageContext';

/**
 * 首页 — 单页滚动结构
 * 桌面端使用 JS 接管的丝滑整页滚动（easeInOutCubic 缓动）
 */
export default function Home() {
  const { t } = useT();
  useSmoothScroll();

  return (
    <div className="min-h-screen">
      <a href="#main-content" className="skip-link">
        {t(a11yLabels.skipToContent)}
      </a>
      <Navbar />
      <main id="main-content">
        <Hero />
        <Services />
        <Materials />
        <Contact />
      </main>
      <Footer />
      <BackToTop />
      <WhatsAppFAB />
    </div>
  );
}
