"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { PREFILL_EVENT, useTranslation, type PrefillDetail } from "@/lib/i18n/LanguageProvider";
import type { ContactDomain, ProfileKey } from "@/lib/i18n/translations";

interface FormState {
  name: string;
  reach: string;
  profile: ProfileKey;
  domains: ContactDomain[];
  brief: string;
}
type Errors = Partial<Record<"name" | "reach" | "domains" | "brief", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s().-]{8,}$/;
const PROFILES: ProfileKey[] = ["individual", "enterprise", "institution"];
const DOMAINS: ContactDomain[] = ["energy", "robotics", "ai", "digital"];
const EMPTY: FormState = { name: "", reach: "", profile: "enterprise", domains: [], brief: "" };

export function ContactSection() {
  const { t } = useTranslation();
  const f = t.contact.form;
  const reduce = useReducedMotion();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const onPrefill = (e: Event) => {
      const d = (e as CustomEvent<PrefillDetail>).detail;
      setSent(false);
      setForm((prev) => ({
        ...prev,
        profile: d.profile ?? prev.profile,
        domains: d.domain && !prev.domains.includes(d.domain) ? [...prev.domains, d.domain] : prev.domains,
      }));
    };
    window.addEventListener(PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(PREFILL_EVENT, onPrefill);
  }, []);

  const validate = (s: FormState): Errors => {
    const e: Errors = {};
    if (s.name.trim().length < 3) e.name = f.errors.name;
    const r = s.reach.trim();
    if (!EMAIL_RE.test(r) && !PHONE_RE.test(r)) e.reach = f.errors.reach;
    if (s.domains.length === 0) e.domains = f.errors.domains;
    if (s.brief.trim().length < 20) e.brief = f.errors.brief;
    return e;
  };

  // Validation instantanée après la première tentative (et re-traduction des messages).
  useEffect(() => {
    if (touched) setErrors(validate(form));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, touched, t]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((s) => ({ ...s, [k]: v }));
  const toggleDomain = (d: ContactDomain) => update("domains", form.domains.includes(d) ? form.domains.filter((x) => x !== d) : [...form.domains, d]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    const body = [
      `${f.name}: ${form.name}`,
      `${f.reach}: ${form.reach}`,
      `${f.profile}: ${t.contact.profiles[form.profile]}`,
      `${f.domains}: ${form.domains.map((d) => t.contact.domainsList[d]).join(", ")}`,
      "",
      form.brief,
    ].join("\n");
    window.location.href = `mailto:${t.contact.email}?subject=${encodeURIComponent(f.mailSubject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const fieldCls = (err?: string) =>
    `w-full rounded-xl border bg-card px-4 py-3 text-ink placeholder:text-muted/70 outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/15 ${
      err ? "border-red-600" : "border-line"
    }`;

  const info = [
    { Icon: MapPin, text: t.contact.location, href: undefined },
    { Icon: Mail, text: t.contact.email, href: `mailto:${t.contact.email}` },
    { Icon: Phone, text: t.contact.phone, href: undefined },
    { Icon: Clock, text: t.contact.hours, href: undefined },
  ];

  return (
    <section id="contact" className="scroll-mt-20 py-20 lg:py-28" aria-labelledby="contact-title">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="eyebrow">{t.contact.eyebrow}</p>
          <h2 id="contact-title" className="h2 mt-3 text-ink">{t.contact.title}</h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">{t.contact.lead}</p>
          <ul className="mt-10 space-y-4">
            {info.map(({ Icon, text, href }) => (
              <li key={text} className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-accent">
                  <Icon size={20} aria-hidden="true" />
                </span>
                {href ? (
                  <a href={href} className="font-medium text-ink hover:text-accent">{text}</a>
                ) : (
                  <span className="font-medium text-ink">{text}</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-3xl border border-line bg-card p-6 shadow-[0_24px_70px_rgba(7,27,59,0.08)] sm:p-9">
          <AnimatePresence mode="wait">
            {sent ? (
              <motion.div
                key="ok"
                initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex min-h-[420px] flex-col items-center justify-center text-center"
                role="status"
              >
                <motion.span initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-electric text-white">
                  <CheckCircle2 size={40} aria-hidden="true" />
                </motion.span>
                <h3 className="mt-6 text-2xl font-semibold text-ink">{f.successTitle}</h3>
                <p className="mt-3 max-w-sm leading-relaxed text-muted">{f.successText}</p>
                <button
                  type="button"
                  onClick={() => {
                    setForm(EMPTY);
                    setTouched(false);
                    setErrors({});
                    setSent(false);
                  }}
                  className="mt-8 inline-flex min-h-[48px] items-center rounded-full border-2 border-ink px-6 font-semibold text-ink hover:bg-ink hover:text-page"
                >
                  {f.again}
                </button>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={onSubmit} noValidate initial={false} exit={{ opacity: 0 }} className="grid gap-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="f-name" className="mb-2 block text-sm font-semibold text-ink">{f.name}</label>
                    <input id="f-name" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder={f.namePh} aria-invalid={!!errors.name} aria-describedby={errors.name ? "e-name" : undefined} className={fieldCls(errors.name)} />
                    {errors.name && <p id="e-name" className="mt-1.5 text-sm text-red-700">{errors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="f-reach" className="mb-2 block text-sm font-semibold text-ink">{f.reach}</label>
                    <input id="f-reach" autoComplete="email" value={form.reach} onChange={(e) => update("reach", e.target.value)} placeholder={f.reachPh} aria-invalid={!!errors.reach} aria-describedby={errors.reach ? "e-reach" : undefined} className={fieldCls(errors.reach)} />
                    {errors.reach && <p id="e-reach" className="mt-1.5 text-sm text-red-700">{errors.reach}</p>}
                  </div>
                </div>

                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-ink">{f.profile}</legend>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface p-1.5">
                    {PROFILES.map((p) => {
                      const on = form.profile === p;
                      return (
                        <label key={p} className={`relative flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg px-2 text-center text-sm font-semibold transition-colors ${on ? "text-white" : "text-ink hover:text-accent"}`}>
                          <input type="radio" name="profile" value={p} checked={on} onChange={() => update("profile", p)} className="sr-only" />
                          {on && <motion.span layoutId="profile-pill" className="absolute inset-0 rounded-lg bg-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                          <span className="relative">{t.contact.profiles[p]}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset aria-describedby={errors.domains ? "e-domains" : undefined}>
                  <legend className="mb-2 text-sm font-semibold text-ink">{f.domains}</legend>
                  <div id="f-domains" tabIndex={-1} className="flex flex-wrap gap-2 outline-none">
                    {DOMAINS.map((d) => {
                      const on = form.domains.includes(d);
                      return (
                        <label key={d} className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 px-5 text-sm font-semibold transition-colors ${on ? "border-electric bg-electric text-white" : "border-line bg-card text-ink hover:border-electric"}`}>
                          <input type="checkbox" checked={on} onChange={() => toggleDomain(d)} className="sr-only" />
                          {t.contact.domainsList[d]}
                        </label>
                      );
                    })}
                  </div>
                  {errors.domains && <p id="e-domains" className="mt-1.5 text-sm text-red-700">{errors.domains}</p>}
                </fieldset>

                <div>
                  <label htmlFor="f-brief" className="mb-2 block text-sm font-semibold text-ink">{f.brief}</label>
                  <textarea id="f-brief" rows={5} value={form.brief} onChange={(e) => update("brief", e.target.value)} placeholder={f.briefPh} aria-invalid={!!errors.brief} aria-describedby={errors.brief ? "e-brief" : undefined} className={`${fieldCls(errors.brief)} resize-y`} />
                  {errors.brief && <p id="e-brief" className="mt-1.5 text-sm text-red-700">{errors.brief}</p>}
                </div>

                <button type="submit" className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-electric px-7 font-semibold text-white transition-colors hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy">
                  {f.submit}
                  <Send size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
