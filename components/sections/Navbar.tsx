"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { lockScroll } from "@/components/ui/SmoothScroll";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useQuote } from "@/components/quote/QuoteProvider";
import type { Locale } from "@/lib/i18n/translations";
import { useReduced } from "@/lib/useReduced";

function LangToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useTranslation();
  const options: Locale[] = ["fr", "en"];
  return (
    <div role="group" aria-label={t.nav.language} className="relative inline-flex rounded-full bg-surface p-1">
      {options.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={`relative z-10 rounded-full px-3 text-xs font-semibold uppercase transition-colors ${compact ? "min-h-[44px] min-w-[52px]" : "h-8 min-w-[44px]"} ${
            locale === l ? "text-white" : "text-ink hover:text-accent"
          }`}
        >
          {locale === l && (
            <motion.span layoutId={compact ? "lang-pill-m" : "lang-pill"} className="absolute inset-0 -z-10 rounded-full bg-pill" transition={{ type: "spring", stiffness: 500, damping: 35 }} />
          )}
          {l}
        </button>
      ))}
    </div>
  );
}

export function Navbar({ home = "" }: { home?: string } = {}) {
  const { t } = useTranslation();
  const quote = useQuote();
  const reduce = useReduced();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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
    lockScroll(true);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const links = [
    { href: `${home}#energy`, label: t.nav.energy },
    { href: `${home}#robotics`, label: t.nav.robotics },
    { href: `${home}#ai`, label: t.nav.ai },
    { href: `${home}#services`, label: t.nav.services },
    { href: `${home}#work`, label: t.nav.work },
    { href: `${home}#team`, label: t.nav.team },
    { href: "/blog/", label: t.nav.blog },
    { href: `${home}#contact`, label: t.nav.contact },
  ];

  return (
    <header
      style={{ top: "var(--banner-h, 0px)" }}
      className={`fixed inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? "border-b border-line bg-page/75 shadow-[0_8px_30px_rgba(7,27,59,0.06)] backdrop-blur-xl" : "bg-page/85 backdrop-blur-md"
      }`}
    >
      <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8" aria-label="Principal">
        {/* Zone de protection du logo : padding vertical ≥ hauteur du « E » */}
        <a href={home ? "/" : "#top"} aria-label={t.nav.home} className="flex shrink-0 items-center py-3">
          <Image src="/logos/eraico-horizontal.svg" alt="ERAICO — Innovation Beyond Limits" width={176} height={26} priority className="h-auto w-[160px] min-w-[160px] sm:w-[176px] dark:hidden" />
          <Image src="/logos/eraico-horizontal-white.svg" alt="ERAICO — Innovation Beyond Limits" width={176} height={26} priority className="hidden h-auto w-[160px] min-w-[160px] sm:w-[176px] dark:block" />
        </a>

        <ul className="hidden items-center gap-0.5 xl:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-full px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-accent">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 xl:flex">
          <ThemeToggle />
          <LangToggle />
          <button type="button" onClick={() => quote.open()} className="inline-flex h-11 items-center rounded-full bg-electric px-5 text-sm font-semibold text-white transition-colors hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy">
            {t.nav.cta}
          </button>
        </div>

        <div className="flex items-center gap-1 xl:hidden">
        <ThemeToggle />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.nav.menu}
          aria-expanded={open}
          aria-controls="mobile-drawer"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface"
        >
          <Menu size={22} />
        </button>
        </div>
      </nav>

      {mounted &&
        createPortal(
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-[90] bg-navy/70 backdrop-blur-sm xl:hidden"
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
              data-lenis-prevent className="fixed inset-y-0 right-0 z-[91] flex w-[86%] max-w-sm flex-col overflow-y-auto border-l border-line bg-page p-6 shadow-2xl xl:hidden"
              initial={reduce ? { opacity: 0 } : { x: "100%" }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="flex items-center justify-between">
                <LangToggle compact />
                <button type="button" onClick={() => setOpen(false)} aria-label={t.nav.close} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface">
                  <X size={22} />
                </button>
              </div>
              <ul className="mt-8 flex flex-col gap-1">
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} onClick={() => setOpen(false)} className="flex min-h-[52px] items-center rounded-xl px-4 text-lg font-semibold text-ink hover:bg-surface">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => { setOpen(false); quote.open(); }} className="mt-auto inline-flex min-h-[52px] items-center justify-center rounded-full bg-electric px-6 font-semibold text-white hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy">
                {t.nav.cta}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>,
          document.body,
        )}
    </header>
  );
}
