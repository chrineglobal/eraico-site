"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Home, Landmark, Check } from "lucide-react";
import { prefillContact, useTranslation } from "@/lib/i18n/LanguageProvider";
import type { ProfileKey } from "@/lib/i18n/translations";
import { Photo, PHOTOS } from "@/components/ui/Photo";
import { useReduced } from "@/lib/useReduced";

const TAB_PHOTO: Record<ProfileKey, { id: number; alt: string }> = {
  individual: { id: PHOTOS.laptopYellow, alt: "Jeune homme travaillant sur son ordinateur portable" },
  enterprise: { id: PHOTOS.lagosOffice, alt: "Femmes d'affaires travaillant sur ordinateurs dans un bureau moderne à Lagos" },
  institution: { id: PHOTOS.yaoundeArena, alt: "Vue aérienne de Yaoundé et du Palais polyvalent des sports" },
};

const TABS: { key: ProfileKey; Icon: typeof Home }[] = [
  { key: "individual", Icon: Home },
  { key: "enterprise", Icon: Building2 },
  { key: "institution", Icon: Landmark },
];

export function AudienceTabs() {
  const { t } = useTranslation();
  const reduce = useReduced();
  const [active, setActive] = useState<ProfileKey>("enterprise");
  const tab = t.audience.tabs[active];
  const ActiveIcon = TABS.find((x) => x.key === active)!.Icon;

  return (
    <section id="solutions" className="scroll-mt-20 bg-surface/60 py-20 lg:py-28" aria-labelledby="audience-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">{t.audience.eyebrow}</p>
            <h2 id="audience-title" className="h2 mt-3 text-ink">{t.audience.title}</h2>
          </div>

          <div role="tablist" aria-label={t.audience.eyebrow} className="flex w-full gap-1 rounded-full bg-card p-1.5 shadow-sm sm:w-auto">
            {TABS.map(({ key, Icon }) => {
              const selected = key === active;
              return (
                <button
                  key={key}
                  role="tab"
                  type="button"
                  id={`tab-${key}`}
                  aria-selected={selected}
                  aria-controls="audience-panel"
                  onClick={() => setActive(key)}
                  className={`relative flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-xs font-semibold sm:text-sm transition-colors sm:flex-none sm:px-5 ${
                    selected ? "text-white" : "text-ink hover:text-accent"
                  }`}
                >
                  {selected && <motion.span layoutId="audience-pill" className="absolute inset-0 rounded-full bg-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <Icon size={16} className="relative hidden sm:block" aria-hidden="true" />
                  <span className="relative">{t.audience.tabs[key].label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div id="audience-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className="mt-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="grid gap-6 overflow-hidden rounded-3xl bg-card p-4 shadow-[0_20px_60px_rgba(7,27,59,0.06)] sm:p-6 lg:grid-cols-[1fr_1.1fr_0.9fr] lg:gap-10"
            >
              <div className="relative h-56 overflow-hidden rounded-2xl sm:h-72 lg:h-auto lg:min-h-[340px]">
                <Photo id={TAB_PHOTO[active].id} alt={TAB_PHOTO[active].alt} sizes="(min-width:1024px) 33vw, 100vw" />
              </div>
              <div className="p-3 sm:p-4 lg:py-6">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-electric text-white">
                  <ActiveIcon size={26} aria-hidden="true" />
                </span>
                <h3 className="mt-6 text-2xl font-semibold text-ink sm:text-3xl">{tab.title}</h3>
                <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-muted">{tab.text}</p>
                <button
                  type="button"
                  onClick={() => prefillContact({ profile: active })}
                  className="group mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-electric px-6 font-semibold text-white transition-colors hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy"
                >
                  {t.audience.cta}
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </button>
              </div>
              <ul className="flex flex-col justify-center gap-3 p-3 pt-0 sm:p-4 lg:pr-6">
                {tab.points.map((p, i) => (
                  <motion.li
                    key={p}
                    initial={reduce ? false : { opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.08 }}
                    className="flex items-center gap-4 rounded-2xl bg-surface px-5 py-4 font-medium text-ink"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan text-navy">
                      <Check size={16} strokeWidth={3} aria-hidden="true" />
                    </span>
                    {p}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
