"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import type { Locale } from "@/lib/i18n/translations";

function LangToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useTranslation();
  const options: Locale[] = ["fr", "en"];
  return (
    <div role="group" aria-label={t.nav.language} className="relative inline-flex rounded-full bg-mist p-1">
      {options.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={`relative z-10 rounded-full px-3 text-xs font-semibold uppercase transition-colors ${compact ? "min-h-[44px] min-w-[52px]" : "h-8 min-w-[44px]"} ${
            locale === l ? "text-white" : "text-navy hover:text-electric"
          }`}
        >
          {locale === l && (
            <motion.span layoutId={compact ? "lang-pill-m" : "lang-pill"} className="absolute inset-0 -z-10 rounded-full bg-navy" transition={{ type: "spring", stiffness: 500, damping: 35 }} />
          )}
          {l}
        </button>
      ))}
    </div>
  );
}

export function Navbar() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const links = [
    { href: "#energy", label: t.nav.energy },
    { href: "#robotics", label: t.nav.robotics },
    { href: "#ai", label: t.nav.ai },
    { href: "#solutions", label: t.nav.solutions },
    { href: "#contact", label: t.nav.contact },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? "border-b border-mist bg-white/75 shadow-[0_8px_30px_rgba(7,27,59,0.06)] backdrop-blur-xl" : "bg-white/40 backdrop-blur-md"
      }`}
    >
      <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8" aria-label="Principal">
        {/* Zone de protection du logo : padding vertical ≥ hauteur du « E » */}
        <a href="#top" aria-label={t.nav.home} className="flex shrink-0 items-center py-3">
          <Image src="/logos/eraico-horizontal.svg" alt="ERAICO — Innovation Beyond Limits" width={176} height={26} priority className="h-auto w-[160px] min-w-[160px] sm:w-[176px]" />
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-full px-4 py-2 text-sm font-medium text-navy transition-colors hover:bg-mist hover:text-electric">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          <LangToggle />
          <a href="#contact" className="inline-flex h-11 items-center rounded-full bg-electric px-5 text-sm font-semibold text-white transition-colors hover:bg-navy">
            {t.nav.cta}
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.nav.menu}
          aria-expanded={open}
          aria-controls="mobile-drawer"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-navy hover:bg-mist lg:hidden"
        >
          <Menu size={22} />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-navy/40 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              id="mobile-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="fixed inset-y-0 right-0 z-50 flex w-[86%] max-w-sm flex-col bg-white p-6 shadow-2xl lg:hidden"
              initial={reduce ? { opacity: 0 } : { x: "100%" }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="flex items-center justify-between">
                <LangToggle compact />
                <button type="button" onClick={() => setOpen(false)} aria-label={t.nav.close} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-mist">
                  <X size={22} />
                </button>
              </div>
              <ul className="mt-8 flex flex-col gap-1">
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} onClick={() => setOpen(false)} className="flex min-h-[52px] items-center rounded-xl px-4 text-lg font-semibold text-navy hover:bg-mist">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
              <a href="#contact" onClick={() => setOpen(false)} className="mt-auto inline-flex min-h-[52px] items-center justify-center rounded-full bg-electric px-6 font-semibold text-white hover:bg-navy">
                {t.nav.cta}
              </a>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
