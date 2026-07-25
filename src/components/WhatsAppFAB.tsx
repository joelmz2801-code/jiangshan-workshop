import { MessageCircle } from 'lucide-react';
import { whatsappLink, a11yLabels } from '@/data/content';
import { useT } from '@/i18n/LanguageContext';

/**
 * 常驻 WhatsApp 咨询按钮
 * 本地服务类站点最直接的转化入口 — 任何位置一键联系，无需滚到底部。
 */
export default function WhatsAppFAB() {
  const { t } = useT();
  const label = t(a11yLabels.whatsappCta);

  return (
    <a
      href={whatsappLink('你好，我想咨询修复服务 / Hi, I would like to ask about your repair service.')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full no-underline shadow-lg transition-transform duration-200 hover:scale-105"
      style={{
        background: '#25D366',
        color: '#ffffff',
        boxShadow: '0 6px 20px hsl(0 0% 0% / 0.18)',
      }}
    >
      <MessageCircle size={22} />
    </a>
  );
}
