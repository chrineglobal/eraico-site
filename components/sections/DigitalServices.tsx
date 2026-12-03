"use client";

import { motion } from "framer-motion";
import { ArrowRight, Bot, Check, Globe, LayoutDashboard, Smartphone, Sparkles, type LucideIcon } from "lucide-react";
import { prefillContact, useTranslation } from "@/lib/i18n/LanguageProvider";
import type { ServiceKey } from "@/lib/i18n/translations";
import type { ServiceId } from "@/lib/i18n/quote";
import { useReduced } from "@/lib/useReduced";

const SERVICES: { key: ServiceKey; Icon: LucideIcon; quote: ServiceId }[] = [
  { key: "web", Icon: Globe, quote: "website" },
  { key: "mobile", Icon: Smartphone, quote: "mobile" },
  { key: "software", Icon: LayoutDashboard, quote: "saas" },
  { key: "automation", Icon: Bot, quote: "task_automation" },
];

export function DigitalServices() {
  const { t } = useTranslation();
  const reduce = useReduced();

  return (
    <section id="services" className="relative scroll-mt-20 overflow-hidden bg-surface/60 py-20 lg:py-28" aria-labelledby="services-title">
      <div className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-3xl">
          <p className="eyebrow inline-flex items-center gap-2">
            <Sparkles size={14} aria-hidden="true" /> {t.services.eyebrow}
          </p>
          <h2 id="services-title" className="h2 mt-3 text-ink">{t.services.title}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.services.lead}</p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {SERVICES.map(({ key, Icon, quote }, i) => {
            const s = t.services.items[key];
            return (
              <motion.article
                key={key}
                initial={reduce ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, delay: (i % 2) * 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-card p-7 transition-shadow hover:shadow-[0_24px_60px_rgba(8,102,217,0.15)] sm:p-9"
              >
                <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-cyan/10 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
                <div className="relative flex items-start justify-between gap-4">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-electric text-white transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
                    <Icon size={26} aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink">
                    <span className="text-muted">{t.services.from} · </span>
                    {s.delay}
                  </span>
                </div>
                <h3 className="relative mt-6 text-xl font-semibold text-ink sm:text-2xl">{s.name}</h3>
                <p className="relative mt-3 leading-relaxed text-muted">{s.text}</p>
                <ul className="relative mt-6 space-y-2.5">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-start gap-3 text-ink">
                      <Check size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => prefillContact({ services: [quote] })}
                  className="relative mt-8 inline-flex items-center gap-2 self-start text-sm font-semibold text-accent"
                >
                  {t.services.start}
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </button>
              </motion.article>
            );
          })}
        </div>

        <p className="mt-8 rounded-2xl border border-dashed border-line px-5 py-4 text-center text-sm font-medium text-ink">{t.services.included}</p>
      </div>
    </section>
  );
}
