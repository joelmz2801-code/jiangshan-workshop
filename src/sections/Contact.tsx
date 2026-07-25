import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Phone, Mail, Send, CheckCircle2, Link as LinkIcon } from 'lucide-react';
import {
  contactInfo,
  sectionTitles,
  serviceAreas,
  serviceAreasTitle,
  contactFormText,
  whatsappLink,
} from '@/data/content';
import { staggerContainer, staggerItem, viewportOnce } from '@/lib/motion';
import SectionTitle from '@/components/SectionTitle';
import { useT } from '@/i18n/LanguageContext';

const iconMap = {
  'map-pin': MapPin,
  phone: Phone,
  mail: Mail,
  link: LinkIcon,
} as const;

interface FormState {
  name: string;
  phone: string;
  message: string;
}

interface FormErrors {
  name?: string;
  phone?: string;
  message?: string;
}

const initialState: FormState = { name: '', phone: '', message: '' };

/** 单个字段最大长度，避免超长内容撑爆 WhatsApp 链接 */
const MAX = { name: 60, phone: 25, message: 800 } as const;

/**
 * 联系我们区
 * - 左侧：WhatsApp/邮箱/小红书 + 服务区域
 * - 右侧：咨询表单
 *
 * 表单提交策略：本站是纯静态托管，没有后端。
 * 以前的实现只是弹一个「已提交」的假提示，客户填的内容其实丢了。
 * 现在改为把内容拼成 WhatsApp 预填消息并打开对话，线索真正送达。
 */
export default function Contact() {
  const { mode, t } = useT();
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  // 蜜罐字段：真人看不到，机器人会填 — 填了就静默丢弃
  const [honeypot, setHoneypot] = useState('');

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!form.name.trim()) {
      e.name = t(contactFormText.nameError);
    }
    if (!form.phone.trim()) {
      e.phone = t(contactFormText.phoneError);
    } else if (!/^[\d\s+\-()]{6,20}$/.test(form.phone.trim())) {
      e.phone = t(contactFormText.phoneFormatError);
    }
    if (!form.message.trim()) {
      e.message = t(contactFormText.messageError);
    } else if (form.message.trim().length < 5) {
      e.message = t(contactFormText.messageShortError);
    }
    return e;
  };

  const handleSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    // 机器人提交：假装成功，不做任何事
    if (honeypot.trim()) {
      setSubmitted(true);
      setForm(initialState);
      return;
    }

    const lines = [
      `【${contactFormText.waTitle.zh} / ${contactFormText.waTitle.en}】`,
      `${contactFormText.nameLabel.zh} / ${contactFormText.nameLabel.en}: ${form.name.trim()}`,
      `${contactFormText.phoneLabel.zh} / ${contactFormText.phoneLabel.en}: ${form.phone.trim()}`,
      `${contactFormText.messageLabel.zh} / ${contactFormText.messageLabel.en}: ${form.message.trim()}`,
    ];
    window.open(whatsappLink(lines.join('\n')), '_blank', 'noopener,noreferrer');

    setSubmitted(true);
    setForm(initialState);
    setTimeout(() => setSubmitted(false), 6000);
  };

  const update =
    (field: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };

  const inputBaseStyle = {
    width: '100%',
    padding: '12px 16px',
    background: 'hsl(var(--background))',
    border: '1px solid hsl(var(--border))',
    borderRadius: 'var(--radius-sm)',
    color: 'hsl(var(--foreground))',
    fontSize: '16px', // 16px 以下 iOS Safari 会自动放大页面
    fontFamily: 'inherit',
    outline: 'none',
    transition: 'border-color 160ms ease',
  } as const;

  return (
    <section
      id="contact"
      className="snap-section px-6 lg:px-8"
      style={{ paddingTop: '96px', paddingBottom: '48px' }}
    >
      <div className="mx-auto w-full" style={{ maxWidth: '1280px' }}>
        <SectionTitle
          title={sectionTitles.contact.title}
          subtitle={sectionTitles.contact.subtitle}
        />

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="grid grid-cols-1 md:grid-cols-2"
          style={{ gap: '3rem', marginTop: '4rem' }}
        >
          {/* 左侧：联系信息 */}
          <motion.div variants={staggerItem} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {contactInfo.map((item) => {
              const Icon = iconMap[item.icon as keyof typeof iconMap] ?? MapPin;
              // 有 href 的项渲染为可点击链接（电话跳 WhatsApp、邮箱跳 mailto）
              const Tag: React.ElementType = item.href ? 'a' : 'div';
              const isExternal = !!item.href && item.href.startsWith('http');
              const linkProps = item.href
                ? {
                    href: item.href,
                    ...(isExternal
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {}),
                  }
                : {};
              return (
                <Tag
                  key={item.key}
                  className="flex"
                  style={{
                    gap: '1rem',
                    alignItems: 'flex-start',
                    textDecoration: 'none',
                    cursor: item.href ? 'pointer' : 'default',
                  }}
                  {...linkProps}
                >
                  <span
                    className="shrink-0"
                    style={{
                      color: 'hsl(var(--muted-foreground))',
                      marginTop: '2px',
                      display: 'inline-flex',
                    }}
                  >
                    <Icon size={20} />
                  </span>
                  <div>
                    <span
                      style={{
                        // 双语模式下 WhatsApp/邮箱 label 只显示英文（金色字体），避免中英文重复
                        color: mode === 'bi' ? 'hsl(var(--secondary))' : 'hsl(var(--foreground))',
                        fontSize: '15px',
                        fontWeight: 600,
                        display: 'block',
                        marginBottom: '0.25rem',
                        letterSpacing: '0.02em',
                      }}
                    >
                      {mode === 'bi' ? item.label.en : t(item.label)}
                    </span>
                    <span
                      style={{
                        color: item.href
                          ? 'hsl(var(--secondary))'
                          : 'hsl(var(--muted-foreground))',
                        fontSize: '15px',
                        lineHeight: 1.6,
                        textDecoration: item.href ? 'underline' : 'none',
                        textDecorationColor: 'hsl(var(--border))',
                        textUnderlineOffset: '3px',
                      }}
                    >
                      {item.value}
                    </span>
                  </div>
                </Tag>
              );
            })}

            {/* 服务覆盖区域（中英双语）— 替代原地图占位 */}
            <div
              style={{
                background: 'hsl(var(--muted))',
                border: '1px solid hsl(var(--border))',
                borderRadius: 'var(--radius)',
                padding: '2rem',
              }}
            >
              <div className="flex items-center justify-center" style={{ gap: '0.5rem' }}>
                <MapPin size={18} style={{ color: 'hsl(var(--secondary))' }} />
                {mode === 'bi' ? (
                  <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.2, alignItems: 'center' }}>
                    <span
                      className="font-sans font-semibold"
                      style={{
                        color: 'hsl(var(--foreground))',
                        fontSize: '16px',
                        letterSpacing: '0.02em',
                      }}
                    >
                      {serviceAreasTitle.zh}
                    </span>
                    <span
                      className="font-sans"
                      style={{
                        color: 'hsl(var(--secondary))',
                        fontSize: '12px',
                        opacity: 0.85,
                        marginTop: '2px',
                        letterSpacing: '0.02em',
                      }}
                    >
                      {serviceAreasTitle.en}
                    </span>
                  </span>
                ) : (
                  <span
                    className="font-sans font-semibold"
                    style={{
                      color: 'hsl(var(--foreground))',
                      fontSize: '16px',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {t(serviceAreasTitle)}
                  </span>
                )}
              </div>
              <div
                className="flex flex-wrap items-center justify-center"
                style={{ gap: '1.5rem', marginTop: '1.25rem' }}
              >
                {serviceAreas.map((area) => (
                  <div
                    key={area.en}
                    className="text-center"
                    style={{ minWidth: '80px' }}
                  >
                    <div
                      style={{
                        color: 'hsl(var(--foreground))',
                        fontSize: '17px',
                        fontWeight: 600,
                        lineHeight: 1.3,
                      }}
                    >
                      {mode === 'en' ? area.en : area.zh}
                    </div>
                    {(mode === 'bi' || mode === 'en') && (
                      <div
                        style={{
                          color: 'hsl(var(--muted-foreground))',
                          fontSize: '13px',
                          marginTop: '0.25rem',
                          letterSpacing: '0.02em',
                        }}
                      >
                        {area.en}
                      </div>
                    )}
                    {mode === 'zh' && (
                      <div
                        style={{
                          color: 'hsl(var(--muted-foreground))',
                          fontSize: '13px',
                          marginTop: '0.25rem',
                          letterSpacing: '0.02em',
                          visibility: 'hidden',
                        }}
                      >
                        &nbsp;
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* 右侧：咨询表单 */}
          <motion.form
            variants={staggerItem}
            onSubmit={handleSubmit}
            noValidate
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >
            {/* 蜜罐 — 对真人隐藏 */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
              <label htmlFor="contact-company">Company</label>
              <input
                id="contact-company"
                name="company"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="contact-name"
                style={{
                  display: 'block',
                  color: 'hsl(var(--foreground))',
                  fontSize: '14px',
                  fontWeight: 600,
                  marginBottom: '0.5rem',
                }}
              >
                {mode === 'bi' ? (
                  <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.2 }}>
                    <span>{contactFormText.nameLabel.zh}</span>
                    <span style={{ fontSize: '12px', color: 'hsl(var(--secondary))', opacity: 0.85, marginTop: '2px', letterSpacing: '0.02em' }}>
                      {contactFormText.nameLabel.en}
                    </span>
                  </span>
                ) : (
                  t(contactFormText.nameLabel)
                )}
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={MAX.name}
                value={form.name}
                onChange={update('name')}
                placeholder={t(contactFormText.namePlaceholder)}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'err-name' : undefined}
                style={{
                  ...inputBaseStyle,
                  borderColor: errors.name
                    ? 'hsl(var(--destructive))'
                    : inputBaseStyle.border,
                }}
              />
              {errors.name && (
                <p
                  id="err-name"
                  style={{
                    color: 'hsl(var(--destructive))',
                    fontSize: '13px',
                    marginTop: '0.375rem',
                  }}
                >
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-phone"
                style={{
                  display: 'block',
                  color: 'hsl(var(--foreground))',
                  fontSize: '14px',
                  fontWeight: 600,
                  marginBottom: '0.5rem',
                }}
              >
                {mode === 'bi' ? (
                  <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.2 }}>
                    <span>{contactFormText.phoneLabel.zh}</span>
                    <span style={{ fontSize: '12px', color: 'hsl(var(--secondary))', opacity: 0.85, marginTop: '2px', letterSpacing: '0.02em' }}>
                      {contactFormText.phoneLabel.en}
                    </span>
                  </span>
                ) : (
                  t(contactFormText.phoneLabel)
                )}
              </label>
              <input
                id="contact-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={MAX.phone}
                value={form.phone}
                onChange={update('phone')}
                placeholder={t(contactFormText.phonePlaceholder)}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'err-phone' : undefined}
                style={{
                  ...inputBaseStyle,
                  borderColor: errors.phone
                    ? 'hsl(var(--destructive))'
                    : inputBaseStyle.border,
                }}
              />
              {errors.phone && (
                <p
                  id="err-phone"
                  style={{
                    color: 'hsl(var(--destructive))',
                    fontSize: '13px',
                    marginTop: '0.375rem',
                  }}
                >
                  {errors.phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-message"
                style={{
                  display: 'block',
                  color: 'hsl(var(--foreground))',
                  fontSize: '14px',
                  fontWeight: 600,
                  marginBottom: '0.5rem',
                }}
              >
                {mode === 'bi' ? (
                  <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.2 }}>
                    <span>{contactFormText.messageLabel.zh}</span>
                    <span style={{ fontSize: '12px', color: 'hsl(var(--secondary))', opacity: 0.85, marginTop: '2px', letterSpacing: '0.02em' }}>
                      {contactFormText.messageLabel.en}
                    </span>
                  </span>
                ) : (
                  t(contactFormText.messageLabel)
                )}
              </label>
              <textarea
                id="contact-message"
                name="message"
                maxLength={MAX.message}
                value={form.message}
                onChange={update('message')}
                placeholder={t(contactFormText.messagePlaceholder)}
                rows={4}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? 'err-message' : undefined}
                style={{
                  ...inputBaseStyle,
                  resize: 'vertical',
                  minHeight: '110px',
                  borderColor: errors.message
                    ? 'hsl(var(--destructive))'
                    : inputBaseStyle.border,
                }}
              />
              {errors.message && (
                <p
                  id="err-message"
                  style={{
                    color: 'hsl(var(--destructive))',
                    fontSize: '13px',
                    marginTop: '0.375rem',
                  }}
                >
                  {errors.message}
                </p>
              )}
            </div>

            <motion.button
              type="submit"
              whileHover={{ y: -1, filter: 'brightness(1.08)' }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex items-center justify-center"
              style={{
                padding: '13px 28px',
                background: 'hsl(var(--primary))',
                color: 'hsl(var(--primary-foreground))',
                border: 'none',
                borderRadius: 'var(--radius)',
                fontSize: '15px',
                fontWeight: 600,
                cursor: 'pointer',
                gap: '0.5rem',
              }}
            >
              <Send size={16} />
              {mode === 'bi' ? (
                <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.2, alignItems: 'center' }}>
                  <span>{contactFormText.submit.zh}</span>
                  <span style={{ fontSize: '11px', opacity: 0.85, marginTop: '1px', letterSpacing: '0.02em' }}>
                    {contactFormText.submit.en}
                  </span>
                </span>
              ) : (
                <span>{t(contactFormText.submit)}</span>
              )}
            </motion.button>

            <p
              style={{
                color: 'hsl(var(--muted-foreground))',
                fontSize: '12.5px',
                lineHeight: 1.6,
                margin: 0,
                textAlign: 'center',
              }}
            >
              {t(contactFormText.hint)}
            </p>

            <div aria-live="polite">
              <AnimatePresence>
                {submitted && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="flex items-center"
                    style={{
                      gap: '0.5rem',
                      padding: '12px 16px',
                      background: 'hsl(var(--accent))',
                      color: 'hsl(var(--accent-foreground))',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '14px',
                      lineHeight: 1.6,
                    }}
                  >
                    <CheckCircle2 size={18} className="shrink-0" />
                    {t(contactFormText.success)}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.form>
        </motion.div>
      </div>
    </section>
  );
}
