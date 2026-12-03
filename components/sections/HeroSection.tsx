"use client";

import { useState, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotionConfig, useSpring, useTransform } from "framer-motion";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import type { DomainKey } from "@/lib/i18n/translations";
import { PillarGlyph } from "@/components/ui/PillarIcons";
import { useQuote } from "@/components/quote/QuoteProvider";

const FLOW_PATH =
  "M300 190 C360 100, 520 90, 540 190 C520 290, 360 280, 300 190 C240 100, 80 90, 60 190 C80 290, 240 280, 300 190 Z";

const NODES: { key: DomainKey; x: number; y: number }[] = [
  { key: "energy", x: 60, y: 190 },
  { key: "robotics", x: 300, y: 190 },
  { key: "ai", x: 540, y: 190 },
];

function KineticRibbon() {
  const { t } = useTranslation();
  const reduce = useReducedMotionConfig();
  const [active, setActive] = useState<DomainKey>("robotics");

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 18 });
  const sy = useSpring(my, { stiffness: 80, damping: 18 });
  const backX = useTransform(sx, (v) => v * -10);
  const backY = useTransform(sy, (v) => v * -10);
  const frontX = useTransform(sx, (v) => v * 14);
  const frontY = useTransform(sy, (v) => v * 14);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div className="relative w-full" onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="relative aspect-[600/380] w-full">
        <motion.svg viewBox="0 0 600 380" className="absolute inset-0 h-full w-full overflow-visible" style={{ x: backX, y: backY }} aria-hidden="true">
          <defs>
            <linearGradient id="ribbon" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#071B3B" />
              <stop offset="55%" stopColor="#0866D9" />
              <stop offset="100%" stopColor="#20A5F5" />
            </linearGradient>
            <radialGradient id="halo">
              <stop offset="0%" stopColor="#20A5F5" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#20A5F5" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="300" cy="190" rx="290" ry="170" fill="url(#halo)" />
          <path d={FLOW_PATH} stroke="url(#ribbon)" strokeWidth="26" strokeLinecap="round" fill="none" opacity="0.12" />
          <path d={FLOW_PATH} stroke="url(#ribbon)" strokeWidth="3" fill="none" opacity="0.9" />
        </motion.svg>

        <motion.svg viewBox="0 0 600 380" className="absolute inset-0 h-full w-full overflow-visible" style={{ x: frontX, y: frontY }} role="img" aria-label={t.hero.nodesLabel}>
          {!reduce && (
            <>
              <motion.path
                d={FLOW_PATH}
                stroke="#20A5F5"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
                strokeDasharray="14 34"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: -480 }}
                transition={{ duration: 6, ease: "linear", repeat: Infinity }}
              />
              {[0, 1.4, 2.8, 4.2, 5.6].map((begin, i) => (
                <circle key={i} r={i % 2 ? 3.5 : 5} fill={i % 2 ? "#20A5F5" : "#0866D9"}>
                  <animateMotion dur="7s" begin={`${begin}s`} repeatCount="indefinite" path={FLOW_PATH} rotate="auto" />
                </circle>
              ))}
            </>
          )}

          {NODES.map((n) => {
            const Glyph = PillarGlyph[n.key];
            const isActive = active === n.key;
            return (
              <g
                key={n.key}
                tabIndex={0}
                role="button"
                aria-label={`${t.pillars.items[n.key].name} — ${t.hero.nodes[n.key]}`}
                aria-pressed={isActive}
                onPointerEnter={() => setActive(n.key)}
                onFocus={() => setActive(n.key)}
                onClick={() => setActive(n.key)}
                className="cursor-pointer outline-none"
              >
                {!reduce && isActive && (
                  <motion.circle
                    cx={n.x}
                    cy={n.y}
                    r={44}
                    fill="none"
                    stroke="#20A5F5"
                    strokeWidth="2"
                    initial={{ scale: 0.8, opacity: 0.9 }}
                    animate={{ scale: 1.5, opacity: 0 }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                    style={{ transformOrigin: `${n.x}px ${n.y}px`, transformBox: "view-box" }}
                  />
                )}
                <circle cx={n.x} cy={n.y} r={isActive ? 40 : 34} fill={isActive ? "#071B3B" : "#FFFFFF"} stroke={isActive ? "#0866D9" : "#D5DEEB"} strokeWidth="2" style={{ transition: "all .35s ease" }} />
                <Glyph x={n.x - 18} y={n.y - 18} size={36} color={isActive ? "#FFFFFF" : "#071B3B"} />
              </g>
            );
          })}
        </motion.svg>
      </div>

      <motion.div
        key={active}
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mx-auto mt-4 flex max-w-md items-center gap-3 rounded-2xl border border-line bg-card/80 px-4 py-3 shadow-[0_10px_40px_rgba(7,27,59,0.08)] backdrop-blur"
        aria-live="polite"
      >
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-electric" />
        <p className="text-sm text-ink">
          <span className="font-semibold">{t.pillars.items[active].name}</span>
          <span className="text-muted"> — {t.hero.nodes[active]}</span>
        </p>
      </motion.div>
    </div>
  );
}

export function HeroSection() {
  const { t } = useTranslation();
  const quote = useQuote();
  const reduce = useReducedMotionConfig();
  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const } };

  return (
    <section className="relative overflow-hidden pt-[calc(76px+var(--banner-h,0px))]">
      <div className="grid-lines pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div>
          <motion.p {...rise(0)} className="eyebrow inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-card/70 px-4 py-2 !text-[0.68rem] sm:!text-xs">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan" aria-hidden="true" />
            <span>{t.hero.badge}</span>
          </motion.p>
          <motion.h1 {...rise(0.08)} className="h1 mt-6 text-ink">
            {t.hero.titleA}{" "}
            <span className="bg-gradient-to-r from-electric to-navy dark:from-cyan dark:to-electric bg-clip-text text-transparent">{t.hero.titleB}</span>
          </motion.h1>
          <motion.p {...rise(0.16)} className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted">
            {t.hero.lead}
          </motion.p>
          <motion.div {...rise(0.24)} className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a href="#solutions" className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-electric px-7 font-semibold text-white transition-colors hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy">
              {t.hero.primary}
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </a>
            <button type="button" onClick={() => quote.open()} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border-2 border-ink px-7 font-semibold text-ink transition-colors hover:bg-ink hover:text-page">
              <MessageCircle size={18} />
              {t.hero.secondary}
            </button>
          </motion.div>
          <motion.p {...rise(0.32)} className="signature mt-10 text-xs uppercase text-muted">
            Innovation Beyond Limits
          </motion.p>
        </div>

        <motion.div initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}>
          <KineticRibbon />
        </motion.div>
      </div>
    </section>
  );
}
