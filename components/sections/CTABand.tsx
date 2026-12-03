"use client";

import { motion } from "framer-motion";
import { ArrowRight, CalendarCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { Photo, PHOTOS } from "@/components/ui/Photo";
import { useQuote } from "@/components/quote/QuoteProvider";
import { useReduced } from "@/lib/useReduced";

export function CTABand() {
  const { t } = useTranslation();
  const quote = useQuote();
  const reduce = useReduced();
  return (
    <section className="px-5 pt-20 sm:px-8 lg:pt-28" aria-labelledby="cta-title">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto grid max-w-7xl overflow-hidden rounded-[2rem] bg-electric text-white lg:grid-cols-[1.3fr_1fr]"
      >
        <div className="relative z-10 p-8 sm:p-12 lg:p-14">
          <h2 id="cta-title" className="h2 max-w-xl">{t.cta.title}</h2>
          <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-white/90">{t.cta.text}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => quote.open()} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy transition-colors hover:bg-navy hover:text-white">
              <CalendarCheck size={18} aria-hidden="true" />
              {t.cta.primary}
            </button>
            <a href="#services" className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border-2 border-white px-7 font-semibold text-white transition-colors hover:bg-white hover:text-navy">
              {t.cta.secondary}
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="relative hidden min-h-[320px] lg:block">
          <Photo id={PHOTOS.womenOffice} alt="Deux femmes travaillant ensemble sur un ordinateur portable" sizes="40vw" />
          <div className="absolute inset-0 bg-gradient-to-r from-electric via-electric/20 to-transparent" aria-hidden="true" />
        </div>
      </motion.div>
    </section>
  );
}
