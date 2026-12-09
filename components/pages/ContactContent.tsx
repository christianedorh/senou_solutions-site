"use client";
import { useRef, useState } from "react";
import Script from "next/script";
import { verifyVisitor } from "@/lib/turnstile-client";
import { PrivacyDialog } from "./PrivacyDialog";
import { contactAction } from "@/lib/card-quote";
import { motion } from "motion/react";
import { EnvelopeSimple, Phone, ArrowUpRight, MapPin, WhatsappLogo, CheckCircle, LinkedinLogo, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import { useI18n } from "@/components/providers/I18n";
import { SOCIAL_URLS } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import s from "./ContactContent.module.css";

const DETAIL_ICONS: Record<string, PhosphorIcon> = { email: EnvelopeSimple, phone: Phone, whatsapp: WhatsappLogo, address: MapPin };
const PHONE_COUNTRIES = { "+228": "Togo", "+33": "France" };
const SOCIAL_ICONS: Record<string, PhosphorIcon> = { LinkedIn: LinkedinLogo };

type Errors = Partial<Record<"name" | "email" | "message", string>>;

export function ContactContent() {
  const { t, p, locale } = useI18n();
  const contactPage = p.contactPage;
  const f = contactPage.form;
  const socials = t.footer.socials.filter((name) => SOCIAL_URLS[name]);
  const [values, setValues] = useState({ name: "", company: "", email: "", subject: f.subjects[0] as string, message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const requestId = useRef<string | null>(null);
  const running = useRef(false);
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const validate = (): Errors => {
    const err: Errors = {};
    if (!values.name.trim()) err.name = f.errors.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) err.email = f.errors.email;
    if (values.message.trim().length < 10) err.message = f.errors.message;
    return err;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (running.current) return;
    const err = validate();
    setErrors(err);
    if (Object.keys(err).length) {
      const first = Object.keys(err)[0];
      (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    if (!sitekey || !container.current) {
      setFailed(true);
      return;
    }
    running.current = true;
    setPending(true);
    setFailed(false);
    setSent(false);
    try {
      const token = await verifyVisitor(container.current, sitekey, locale, contactAction);
      requestId.current ??= crypto.randomUUID();
      const response = await fetch(process.env.NEXT_PUBLIC_FORM_ENDPOINT || "/api/card-quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, kind: "contact", locale, token, requestId: requestId.current }),
        signal: AbortSignal.timeout(18000),
      });
      if (!response.ok || (await response.json()).ok !== true) throw new Error("Contact delivery failed");
      requestId.current = null;
      setValues({ name: "", company: "", email: "", subject: f.subjects[0], message: "" });
      setSent(true);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
      running.current = false;
    }
  };

  return (
    <div className={`container ${s.wrap}`}>
      {sitekey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" />}
      <Reveal>
        <form className={s.form} onSubmit={onSubmit} noValidate>
          <div className={s.row}>
            <label className={s.field}>
              <span className={s.label}>{f.name}<span className={s.requiredMark} aria-hidden="true"> *</span></span>
              <input name="name" required maxLength={120} type="text" autoComplete="name" value={values.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} />
              {errors.name && (
                <span id="err-name" className={s.error} role="alert">
                  {errors.name}
                </span>
              )}
            </label>
            <label className={s.field}>
              <span className={s.label}>{f.email}<span className={s.requiredMark} aria-hidden="true"> *</span></span>
              <input name="email" required maxLength={254} type="email" autoComplete="email" inputMode="email" value={values.email} onChange={set("email")} aria-invalid={!!errors.email} aria-describedby={errors.email ? "err-email" : undefined} />
              {errors.email && (
                <span id="err-email" className={s.error} role="alert">
                  {errors.email}
                </span>
              )}
            </label>
          </div>
          <label className={s.field}>
            <span className={s.label}>{f.company}</span>
            <input name="company" maxLength={160} type="text" autoComplete="organization" value={values.company} onChange={set("company")} />
          </label>
          <label className={s.field}>
            <span className={s.label}>{f.subject}<span className={s.requiredMark} aria-hidden="true"> *</span></span>
            <select name="subject" required value={values.subject} onChange={set("subject")}>
              {f.subjects.map((sj) => (
                <option key={sj} value={sj}>
                  {sj}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span className={s.label}>{f.message}<span className={s.requiredMark} aria-hidden="true"> *</span></span>
            <textarea name="message" required maxLength={4000} rows={6} value={values.message} onChange={set("message")} aria-invalid={!!errors.message} aria-describedby={errors.message ? "err-message" : undefined} />
            {errors.message && (
              <span id="err-message" className={s.error} role="alert">
                {errors.message}
              </span>
            )}
          </label>
          <div ref={container} />
          <div className={s.actions}>
            <Button>{pending ? f.sending : f.submit}</Button>
            <p className={s.hint}>{f.hint}</p>
            <PrivacyDialog locale={locale} />
          </div>
          {failed && <p role="status" className={s.error}>{f.unavailable} <a href={`mailto:${f.to}`}>{f.to}</a>.</p>}
          {sent && (
            <motion.p className={s.success} role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <CheckCircle size={20} weight="fill" /> {f.success}
            </motion.p>
          )}
        </form>
      </Reveal>

      <aside className={s.aside}>
        {contactPage.details.map((d, i) => {
          const Icon = DETAIL_ICONS[d.key] ?? EnvelopeSimple;
          if (!("text" in d)) {
            return (
              <Reveal key={d.key} delay={0.1 + i * 0.06}>
                <section className={s.detail} aria-labelledby="contact-phones">
                  <span className={s.detailIcon} aria-hidden="true"><Phone size={20} /></span>
                  <h2 id="contact-phones" className={s.detailTitle}>{d.title}</h2>
                  <ul className={s.phoneList}>
                    {t.finalCta.phones.map((number) => {
                      const country = PHONE_COUNTRIES[number.split(" ", 1)[0] as keyof typeof PHONE_COUNTRIES];
                      return <li key={number}>
                        <a className={s.phoneLink} href={`tel:${number.replace(/[^\d+]/g, "")}`}>
                          <span className={s.phoneIdentity}>
                            {country && <span className={s.phoneCountry}>{country}</span>}
                            <span className={s.phoneNumber}>{number}</span>
                          </span>
                          <ArrowUpRight className={s.phoneArrow} size={18} aria-hidden="true" />
                        </a>
                      </li>;
                    })}
                  </ul>
                </section>
              </Reveal>
            );
          }

          const inner = (
            <>
              <span className={s.detailIcon}>
                <Icon size={20} />
              </span>
              <span className={s.detailTitle}>{d.title}</span>
              <span className={s.detailText}>{d.text}</span>
            </>
          );
          const href = "href" in d ? d.href : undefined;
          return (
            <Reveal key={d.key} delay={0.1 + i * 0.06}>
              {href ? (
                <a href={href} className={s.detail} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {inner}
                </a>
              ) : (
                <div className={s.detail}>{inner}</div>
              )}
            </Reveal>
          );
        })}
        {socials.length > 0 && (
          <Reveal delay={0.4}>
            <div className={s.socials}>
              <span className="label">{contactPage.socialsTitle}</span>
              <div className={s.socialRow}>
                {socials.map((name) => {
                  const Icon = SOCIAL_ICONS[name] ?? LinkedinLogo;
                  return (
                    <a key={name} href={SOCIAL_URLS[name]!} aria-label={name} className={s.social} target="_blank" rel="noopener noreferrer">
                      <Icon size={22} />
                    </a>
                  );
                })}
              </div>
            </div>
          </Reveal>
        )}
      </aside>
    </div>
  );
}
