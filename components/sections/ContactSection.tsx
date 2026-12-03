"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Clock, FileText, Mail, MapPin, Phone, ShieldCheck, Timer } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { quoteTranslations } from "@/lib/i18n/quote";
import { useQuote } from "@/components/quote/QuoteProvider";

export function ContactSection() {
  const { t, locale } = useTranslation();
  const q = quoteTranslations[locale];
  const { open } = useQuote();
  const reduce = useReducedMotion();

  const info = [
    { Icon: MapPin, text: t.contact.location, href: undefined },
    { Icon: Mail, text: t.contact.email, href: `mailto:${t.contact.email}` },
    { Icon: Phone, text: t.contact.phone, href: undefined },
    { Icon: Clock, text: t.contact.hours, href: undefined },
  ];
  const perks = [
    { Icon: Timer, text: q.subtitle.split(" · ")[0] },
    { Icon: FileText, text: locale === "fr" ? "Proposition détaillée et gratuite" : "Free, detailed proposal" },
    { Icon: ShieldCheck, text: locale === "fr" ? "Données confidentielles" : "Confidential data" },
  ];

  return (
    <section id="contact" className="scroll-mt-20 py-20 lg:py-28" aria-labelledby="contact-title">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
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
                {href ? <a href={href} className="font-medium text-ink hover:text-accent">{text}</a> : <span className="font-medium text-ink">{text}</span>}
              </li>
            ))}
          </ul>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[2rem] bg-navy p-8 text-white sm:p-10"
        >
          <div className="grid-lines-dark absolute inset-0" aria-hidden="true" />
          <motion.div
            className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-electric/50 blur-3xl"
            animate={reduce ? undefined : { scale: [1, 1.15, 1], opacity: [0.6, 0.9, 0.6] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden="true"
          />
          <div className="relative">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-cyan">{q.subtitle}</p>
            <h3 className="mt-4 text-2xl font-semibold leading-snug sm:text-3xl">{q.title}</h3>

            <ol className="mt-7 flex flex-wrap gap-2">
              {q.steps.map((s, i) => (
                <motion.li
                  key={s}
                  initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 + i * 0.06 }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/85"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-electric text-[10px] font-bold">{i + 1}</span>
                  {s}
                </motion.li>
              ))}
            </ol>

            <ul className="mt-7 space-y-3">
              {perks.map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-white/85">
                  <Icon size={18} className="text-cyan" aria-hidden="true" /> {text}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => open()}
              className="group mt-9 inline-flex min-h-[56px] w-full items-center justify-center gap-3 rounded-full bg-electric px-8 text-lg font-semibold text-white transition-all hover:bg-cyan hover:text-navy sm:w-auto"
            >
              {q.open}
              <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
