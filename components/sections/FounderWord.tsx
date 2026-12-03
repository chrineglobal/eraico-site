"use client";

import { useRef } from "react";
import { motion, useReducedMotionConfig, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Quote } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { useQuote } from "@/components/quote/QuoteProvider";
import { Portrait } from "@/components/ui/Portrait";

type Who = "guia" | "princewill" | "christian";

const PHOTO: Record<Who, string> = {
  guia: "/team/guia.webp",
  princewill: "/team/princewill.webp",
  christian: "/team/christian.webp",
};

const THEME: Record<Who, { section: string; dark: boolean }> = {
  guia: { section: "bg-page", dark: false },
  princewill: { section: "bg-navy text-white", dark: true },
  christian: { section: "bg-surface/60", dark: false },
};

/** Révélation mot par mot, déclenchée à l'entrée dans l'écran. */
function WordReveal({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotionConfig();
  const words = text.split(" ");
  return (
    <motion.span
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={{ show: { transition: { staggerChildren: reduce ? 0 : 0.045 } } }}
    >
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            variants={{
              hidden: reduce ? { opacity: 0 } : { y: "110%", opacity: 0 },
              show: { y: "0%", opacity: 1, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
            }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

export function FounderWord({ who, reverse = false }: { who: Who; reverse?: boolean }) {
  const { t } = useTranslation();
  const { open } = useQuote();
  const reduce = useReducedMotionConfig();
  const f = t.founders[who];
  const theme = THEME[who];
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [60, -60]);
  const bgY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-40, 40]);
  const cta = "cta" in f ? (f as { cta: string }).cta : null;

  return (
    <section ref={ref} className={`relative overflow-hidden py-20 lg:py-28 ${theme.section}`} aria-label={`${f.eyebrow} — ${f.name}`}>
      {theme.dark && <div className="grid-lines-dark pointer-events-none absolute inset-0" aria-hidden="true" />}
      <motion.div
        style={{ y: bgY }}
        className={`pointer-events-none absolute top-10 select-none text-[16rem] font-bold leading-none opacity-[0.05] sm:text-[22rem] ${reverse ? "left-6" : "right-6"}`}
        aria-hidden="true"
      >
        “
      </motion.div>

      <div className={`relative mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 ${reverse ? "lg:[&>*:first-child]:order-2" : ""}`}>
        <motion.div style={{ y }} className="mx-auto w-full max-w-[400px]">
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.85, rotate: reverse ? 4 : -4 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Portrait src={f.photo || PHOTO[who]} alt={`${f.name}, ${f.role}`} phase={who === "guia" ? 0 : who === "princewill" ? 1 : 2} />
          </motion.div>
        </motion.div>

        <div>
          <p className={`inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] ${theme.dark ? "text-cyan" : "text-accent"}`}>
            <Quote size={14} aria-hidden="true" /> {f.eyebrow}
          </p>
          <blockquote className="mt-5">
            <p className={`text-[clamp(1.6rem,3.2vw,2.6rem)] font-semibold leading-[1.18] tracking-tight ${theme.dark ? "text-white" : "text-ink"}`}>
              <WordReveal text={f.lead} />
            </p>
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: 0.5 }}
              className={`mt-6 max-w-xl text-[17px] leading-relaxed ${theme.dark ? "text-white/80" : "text-muted"}`}
            >
              {f.quote}
            </motion.p>
          </blockquote>
          <motion.div
            initial={reduce ? false : { opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="mt-8 flex flex-wrap items-center gap-6"
          >
            <div className="flex items-center gap-4">
              <span className="h-px w-10 bg-cyan" aria-hidden="true" />
              <div>
                <p className={`text-lg font-semibold ${theme.dark ? "text-white" : "text-ink"}`}>{f.name}</p>
                <p className={`text-xs font-medium uppercase tracking-[0.14em] ${theme.dark ? "text-white/70" : "text-muted"}`}>{f.role}</p>
              </div>
            </div>
            {cta && (
              <button
                type="button"
                onClick={() => open()}
                className="group inline-flex min-h-[48px] items-center gap-2 rounded-full bg-electric px-6 font-semibold text-white transition-colors hover:bg-cyan hover:text-navy"
              >
                {cta}
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </button>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
