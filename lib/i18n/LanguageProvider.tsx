"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { translations, type Dictionary, type Locale } from "./translations";

const STORAGE_KEY = "eraico-locale";
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface LanguageContextValue {
  locale: Locale;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("fr");

  // Lit la préférence avant le premier rendu visible (pas de clignotement).
  useIsoLayoutEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "fr" || stored === "en") setLocaleState(stored);
    } catch {
      /* stockage indisponible : on reste en français */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = translations[locale].meta.title;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<LanguageContextValue>(() => ({ locale, t: translations[locale], setLocale }), [locale, setLocale]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useTranslation must be used inside <LanguageProvider>");
  return ctx;
}

/** Évènement utilisé pour pré-remplir le formulaire de contact depuis une autre section. */
export const PREFILL_EVENT = "eraico:prefill";
export interface PrefillDetail {
  domain?: "energy" | "robotics" | "ai" | "digital";
  profile?: "individual" | "enterprise" | "institution";
  services?: import("./quote").ServiceId[];
}
/** Ouvre l'assistant de devis, éventuellement pré-rempli. */
export function prefillContact(detail: PrefillDetail = {}) {
  window.dispatchEvent(new CustomEvent<PrefillDetail>(PREFILL_EVENT, { detail }));
}
