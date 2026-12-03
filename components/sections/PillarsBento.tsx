"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "framer-motion";
import { ArrowUpRight, Check, X } from "lucide-react";
import { prefillContact, useTranslation } from "@/lib/i18n/LanguageProvider";
import { lockScroll } from "@/components/ui/SmoothScroll";
import type { DomainKey } from "@/lib/i18n/translations";
import { PillarGlyph } from "@/components/ui/PillarIcons";
import { Photo, PHOTOS } from "@/components/ui/Photo";

interface CardStyle {
  key: DomainKey;
  className: string;
  dark: boolean;
  photo: number;
  imgH: string;
}

const PHOTO_ALT: Record<DomainKey, string> = {
  energy: "Vue aérienne d'une centrale solaire à De Aar, Afrique du Sud",
  robotics: "Ingénieur assemblant une carte électronique",
  ai: "Étudiants programmant dans un laboratoire informatique",
};

const CARD_PHOTO: Record<DomainKey, number> = { energy: PHOTOS.substation, robotics: PHOTOS.technician, ai: PHOTOS.lagosOffice };

const CARDS: CardStyle[] = [
  { key: "energy", className: "lg:col-span-2 bg-navy text-white", dark: true, photo: PHOTOS.solarFarm, imgH: "h-52 sm:h-60" },
  { key: "robotics", className: "lg:row-span-2 bg-surface text-ink", dark: false, photo: PHOTOS.circuit, imgH: "h-56 lg:h-[26rem]" },
  { key: "ai", className: "lg:col-span-2 bg-card text-ink border border-line", dark: false, photo: PHOTOS.codingLab, imgH: "h-52 sm:h-60" },
];

function Drawer({ domain, onClose }: { domain: DomainKey; onClose: () => void }) {
  const { t } = useTranslation();
  const reduce = useReducedMotionConfig();
  const item = t.pillars.items[domain];
  const Glyph = PillarGlyph[domain];
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    lockScroll(true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      lockScroll(false);
    };
  }, [onClose]);

  return (
    <>
      <motion.div className="fixed inset-0 z-[60] bg-navy/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden="true" />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        data-lenis-prevent className="fixed inset-y-0 right-0 z-[61] flex w-full max-w-lg flex-col overflow-y-auto bg-card shadow-2xl"
        initial={reduce ? { opacity: 0 } : { x: "100%" }}
        animate={reduce ? { opacity: 1 } : { x: 0 }}
        exit={reduce ? { opacity: 0 } : { x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 34 }}
      >
        <div className="relative h-48 shrink-0 overflow-hidden sm:h-56">
          <Photo id={CARD_PHOTO[domain]} alt="" sizes="512px" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" aria-hidden="true" />
        </div>
        <div className="-mt-px flex items-start justify-between gap-4 bg-navy p-7 text-white sm:p-8">
          <div>
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-electric text-white">
              <Glyph size={32} />
            </span>
            <h3 id="drawer-title" className="mt-5 text-2xl font-semibold">{item.name}</h3>
            <p className="mt-2 leading-relaxed text-white/80">{item.tagline}</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t.pillars.close} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-8 p-7 sm:p-8">
          <section>
            <h4 className="eyebrow">{t.pillars.specsTitle}</h4>
            <ul className="mt-4 space-y-3">
              {item.specs.map((s) => (
                <li key={s} className="flex gap-3 text-ink">
                  <Check size={18} className="mt-0.5 shrink-0 text-accent" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h4 className="eyebrow">{t.pillars.timelineTitle}</h4>
            <ol className="relative mt-5 space-y-5 border-l-2 border-line pl-6">
              {item.timeline.map((step, i) => (
                <li key={step} className="relative">
                  <span className="absolute -left-[33px] top-0 flex h-6 w-6 items-center justify-center rounded-full bg-electric text-xs font-semibold text-white">{i + 1}</span>
                  <span className="text-ink">{step}</span>
                </li>
              ))}
            </ol>
          </section>
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(() => prefillContact({ domain }), 250);
            }}
            className="mt-auto inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-electric px-6 font-semibold text-white transition-colors hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy"
          >
            {item.cta}
            <ArrowUpRight size={18} />
          </button>
        </div>
      </motion.aside>
    </>
  );
}

export function PillarsBento() {
  const { t } = useTranslation();
  const reduce = useReducedMotionConfig();
  const [open, setOpen] = useState<DomainKey | null>(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <section className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28" aria-labelledby="pillars-title">
      <div className="max-w-2xl">
        <p className="eyebrow">{t.pillars.eyebrow}</p>
        <h2 id="pillars-title" className="h2 mt-3 text-ink">{t.pillars.title}</h2>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.pillars.lead}</p>
      </div>

      <div className="mt-12 grid gap-5 lg:auto-rows-[minmax(250px,auto)] lg:grid-cols-3">
        {CARDS.map((c, i) => {
          const item = t.pillars.items[c.key];
          const Glyph = PillarGlyph[c.key];
          return (
            <motion.button
              key={c.key}
              id={c.key}
              type="button"
              onClick={() => setOpen(c.key)}
              aria-haspopup="dialog"
              initial={reduce ? false : { opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              whileHover={reduce ? undefined : { y: -6 }}
              className={`group relative flex scroll-mt-28 flex-col overflow-hidden rounded-3xl p-7 text-left sm:p-9 ${c.className}`}
            >
              {c.dark && <div className="grid-lines-dark pointer-events-none absolute inset-0" aria-hidden="true" />}
              {c.key === "ai" && <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan/15 blur-3xl" aria-hidden="true" />}
              <div className={`relative -mx-2 -mt-2 mb-6 overflow-hidden rounded-2xl sm:-mx-4 sm:-mt-4 ${c.imgH}`}>
                <Photo id={c.photo} alt={PHOTO_ALT[c.key]} className="transition-transform duration-700 group-hover:scale-105" />
                <div className={`absolute inset-0 ${c.dark ? "bg-gradient-to-t from-navy/70 to-transparent" : "bg-gradient-to-t from-navy/30 to-transparent"}`} aria-hidden="true" />
              </div>
              <div className="relative">
                <span className={`inline-flex h-16 w-16 items-center justify-center rounded-2xl ${c.dark ? "bg-electric text-white" : "bg-pill text-white"}`}>
                  <Glyph size={36} />
                </span>
                <h3 className="mt-6 text-2xl font-semibold sm:text-3xl">{item.name}</h3>
                <p className={`mt-3 max-w-md leading-relaxed ${c.dark ? "text-white/80" : "text-muted"}`}>{item.tagline}</p>
              </div>
              <div className="relative mt-auto flex flex-wrap items-end justify-between gap-4 pt-8">
                <ul className="flex flex-wrap gap-2">
                  {item.specs.slice(0, 2).map((s) => (
                    <li key={s} className={`rounded-full px-3 py-1 text-xs font-medium ${c.dark ? "bg-white/10 text-white" : "bg-card text-ink"} ${c.key === "ai" ? "!bg-surface" : ""}`}>
                      {s}
                    </li>
                  ))}
                </ul>
                <span className={`inline-flex items-center gap-1 text-sm font-semibold ${c.dark ? "text-white" : "text-accent"}`}>
                  {t.pillars.open}
                  <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>{open && <Drawer domain={open} onClose={close} />}</AnimatePresence>
    </section>
  );
}
