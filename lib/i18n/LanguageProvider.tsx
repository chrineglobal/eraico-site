"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { translations, type Dictionary, type Locale } from "./translations";
import { quoteTranslations, type QuoteDict } from "./quote";
import type { Work } from "../works";

const STORAGE_KEY = "eraico-locale";
const SITE_CACHE = "eraico-site";
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ---------- Réglages publics pilotés par le tableau de bord ---------- */
export type SectionKey =
  | "hero" | "impact" | "founder_guia" | "pillars" | "founder_christian" | "services" | "work"
  | "founder_princewill" | "audience" | "trust" | "team" | "blog" | "cta" | "contact";

type L10n = { fr: string; en: string };
export interface PublicSettings {
  sections: { order: SectionKey[]; hidden: SectionKey[] };
  animations: { intro: boolean; smooth: boolean; reveal: boolean };
  theme: "system" | "light" | "dark";
  banner: { enabled: boolean; text: L10n; link: string; linkLabel: L10n; style: "electric" | "navy" | "cyan" };
  whatsapp: { enabled: boolean; number: string; message: L10n };
  chatbot: { enabled: boolean; name: string; teaserDelay: number; welcome: L10n; teaser: L10n };
  popup: { enabled: boolean; delay: number; title: L10n; text: L10n; cta: L10n };
  integrations: { ga4: string; metaPixel: string; gscVerify: string; bingVerify: string };
  works: Work[] | null;
  seo: { title: L10n; description: L10n };
  form: { steps: { org: boolean; budget: boolean }; requirePhone: boolean; contactEmail: string };
}

export const DEFAULT_ORDER: SectionKey[] = ["hero", "impact", "founder_guia", "pillars", "founder_christian", "services", "work", "founder_princewill", "audience", "trust", "team", "blog", "cta", "contact"];
const L = (fr = "", en = ""): L10n => ({ fr, en });
export const DEFAULT_SETTINGS: PublicSettings = {
  sections: { order: DEFAULT_ORDER, hidden: [] },
  animations: { intro: true, smooth: true, reveal: true },
  theme: "system",
  banner: { enabled: false, text: L(), link: "", linkLabel: L(), style: "electric" },
  whatsapp: { enabled: true, number: "+237671812905", message: L() },
  chatbot: { enabled: true, name: "Assistant ERAICO", teaserDelay: 12, welcome: L(), teaser: L() },
  popup: { enabled: false, delay: 20, title: L(), text: L(), cta: L("Demander un devis", "Request a quote") },
  integrations: { ga4: "", metaPixel: "", gscVerify: "", bingVerify: "" },
  works: null,
  seo: { title: L(), description: L() },
  form: { steps: { org: true, budget: true }, requirePhone: true, contactEmail: "contact@eraico.cm" },
};

export interface ContentOverrides {
  fr?: Record<string, unknown>;
  en?: Record<string, unknown>;
  quote?: { fr?: Record<string, unknown>; en?: Record<string, unknown> };
}

type Plain = Record<string, unknown>;
const isObj = (v: unknown): v is Plain => !!v && typeof v === "object" && !Array.isArray(v);

/** Fusion profonde : les tableaux sont surchargés élément par élément (clés "0", "1"…). */
export function deepMerge<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base) && Array.isArray(over)) return over as T; // réglage : liste remplacée
  if (Array.isArray(base) && isObj(over)) {
    const out = [...base] as unknown[];
    for (const [k, v] of Object.entries(over as Plain)) {
      const i = Number(k);
      if (Number.isInteger(i) && i >= 0 && i < out.length) out[i] = deepMerge(out[i], v);
    }
    return out as T;
  }
  if (isObj(base) && isObj(over)) {
    const out: Plain = { ...base };
    for (const [k, v] of Object.entries(over)) out[k] = k in base ? deepMerge((base as Plain)[k], v) : v;
    return out as T;
  }
  if (typeof base === "function") return base;
  return (typeof over === typeof base ? over : base) as T;
}

interface SitePayload { content: ContentOverrides; settings: PublicSettings }

interface LanguageContextValue {
  locale: Locale;
  t: Dictionary;
  q: QuoteDict;
  settings: PublicSettings;
  setLocale: (locale: Locale) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("fr");
  const [site, setSite] = useState<SitePayload>({ content: {}, settings: DEFAULT_SETTINGS });

  // Langue mémorisée + dernière version connue du contenu, avant le premier rendu visible.
  useIsoLayoutEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "fr" || stored === "en") setLocaleState(stored);
      const cached = window.localStorage.getItem(SITE_CACHE);
      if (cached) {
        const p = JSON.parse(cached) as SitePayload;
        setSite({ content: p.content ?? {}, settings: deepMerge(DEFAULT_SETTINGS, p.settings) });
      }
    } catch {
      /* stockage indisponible */
    }
  }, []);

  // Contenu publié depuis le tableau de bord
  useEffect(() => {
    if (window.location.pathname.startsWith("/admin")) return;
    fetch("/api/site.php", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((p: (SitePayload & { ok?: boolean }) | null) => {
        if (!p?.ok) return;
        const next = { content: (p.content ?? {}) as ContentOverrides, settings: deepMerge(DEFAULT_SETTINGS, p.settings) };
        setSite(next);
        try { window.localStorage.setItem(SITE_CACHE, JSON.stringify(next)); } catch { /* ignore */ }
      })
      .catch(() => { /* site statique sans PHP : on garde les textes par défaut */ });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    // Les pages du blog portent leur propre titre (rendu côté serveur).
    if (window.location.pathname.startsWith("/blog")) return;
    const seo = site.settings.seo;
    document.title = seo.title[locale] || translations[locale].meta.title;
    const desc = seo.description[locale] || translations[locale].meta.description;
    document.querySelector('meta[name="description"]')?.setAttribute("content", desc);
  }, [locale, site.settings.seo]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent("eraico:track", { detail: { type: "lang", label: next } }));
  }, []);

  const value = useMemo<LanguageContextValue>(() => ({
    locale,
    t: deepMerge(translations[locale], site.content[locale]),
    q: deepMerge(quoteTranslations[locale], site.content.quote?.[locale]),
    settings: site.settings,
    setLocale,
  }), [locale, site, setLocale]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useTranslation must be used inside <LanguageProvider>");
  return ctx;
}

/** Évènement utilisé pour ouvrir l'assistant de devis depuis une autre section. */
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

/** Envoie un évènement au suivi intégré (traité par <Tracker />). */
export function track(type: string, label = "") {
  window.dispatchEvent(new CustomEvent("eraico:track", { detail: { type, label } }));
}
