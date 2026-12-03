"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotionConfig } from "framer-motion";
import { MapPin } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { Photo, PHOTOS } from "@/components/ui/Photo";

function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotionConfig();
  const [display, setDisplay] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setDisplay(Math.round(v)) });
    return () => controls.stop();
  }, [inView, value, reduce]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}

export function TrustMetrics() {
  const { t } = useTranslation();
  const reduce = useReducedMotionConfig();

  return (
    <section className="relative overflow-hidden bg-navy py-20 text-white lg:py-28" aria-labelledby="trust-title">
      <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden="true">
        <Photo id={PHOTOS.yaounde} alt="" sizes="100vw" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy via-navy/90 to-navy" aria-hidden="true" />
      <div className="grid-lines-dark pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-40 top-0 h-[480px] w-[480px] rounded-full bg-electric/20 blur-[120px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-cyan">{t.trust.eyebrow}</p>
            <h2 id="trust-title" className="h2 mt-3">{t.trust.title}</h2>
          </div>
          <div>
            <p className="text-[17px] leading-relaxed text-white/80">{t.trust.lead}</p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-white">
              <MapPin size={16} className="text-cyan" aria-hidden="true" /> Yaoundé · Douala · Cameroun
            </p>
          </div>
        </div>

        <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-white/10 lg:grid-cols-4">
          {t.trust.kpis.map((k) => (
            <div key={k.label} className="bg-navy p-6 sm:p-8">
              <dt className="sr-only">{k.label}</dt>
              <dd>
                <span className="block text-4xl font-bold tracking-tight sm:text-5xl">
                  <Counter value={k.value} suffix={k.suffix} />
                </span>
                <span className="mt-2 block text-sm text-white/75">{k.label}</span>
              </dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-20 text-xl font-semibold">{t.trust.methodTitle}</h3>
        <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.trust.steps.map((s, i) => (
            <motion.li
              key={s.name}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-6"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-electric text-sm font-bold text-white">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-5 text-lg font-semibold">{s.name}</p>
              <p className="mt-2 text-sm leading-relaxed text-white/75">{s.text}</p>
              {i < 3 && <span className="absolute right-[-14px] top-11 hidden h-px w-6 bg-cyan/60 lg:block" aria-hidden="true" />}
            </motion.li>
          ))}
        </ol>

        <div className="mt-20 border-t border-white/10 pt-10">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-white/60">{t.trust.partners}</p>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <li key={n} className="flex h-16 items-center justify-center rounded-xl border border-dashed border-white/20 text-xs font-medium uppercase tracking-[0.14em] text-white/50">
                {t.trust.partnerSlot}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
