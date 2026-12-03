"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence } from "framer-motion";
import { PREFILL_EVENT, track, type PrefillDetail } from "@/lib/i18n/LanguageProvider";
import type { ServiceId } from "@/lib/i18n/quote";
import { QuoteWizard, type QuotePrefill } from "./QuoteWizard";

interface QuoteContextValue {
  open: (prefill?: QuotePrefill) => void;
  close: () => void;
}

const QuoteContext = createContext<QuoteContextValue | null>(null);

const DOMAIN_TO_SERVICE: Record<NonNullable<PrefillDetail["domain"]>, ServiceId[]> = {
  energy: ["solar"],
  robotics: ["industrial_automation"],
  ai: ["assistant"],
  digital: [],
};
const PROFILE_MAP: Record<NonNullable<PrefillDetail["profile"]>, QuotePrefill["profile"]> = {
  individual: "individual",
  enterprise: "sme",
  institution: "public",
};

export function QuoteProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; prefill?: QuotePrefill }>({ open: false });

  const open = useCallback((prefill?: QuotePrefill) => { setState({ open: true, prefill }); track("quote_open"); }, []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);

  // Les boutons existants (bento, onglets, services) déclenchent l'assistant via l'évènement de pré-remplissage.
  useEffect(() => {
    const onPrefill = (e: Event) => {
      const d = (e as CustomEvent<PrefillDetail>).detail ?? {};
      open({
        services: d.services ?? (d.domain ? DOMAIN_TO_SERVICE[d.domain] : undefined),
        profile: d.profile ? PROFILE_MAP[d.profile] : undefined,
      });
    };
    window.addEventListener(PREFILL_EVENT, onPrefill);
    // Lien direct : …/#devis ouvre l'assistant
    if (window.location.hash === "#devis") open();
    // Tout lien « #devis » ou élément [data-quote] (articles du blog, contenus publiés) ouvre l'assistant sur place.
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-quote], a[href="#devis"], a[href="/#devis"]');
      if (!el || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      open();
    };
    document.addEventListener("click", onClick);
    return () => { window.removeEventListener(PREFILL_EVENT, onPrefill); document.removeEventListener("click", onClick); };
  }, [open]);

  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <QuoteContext.Provider value={value}>
      {children}
      <AnimatePresence>{state.open && <QuoteWizard key="quote" prefill={state.prefill} onClose={close} />}</AnimatePresence>
    </QuoteContext.Provider>
  );
}

export function useQuote(): QuoteContextValue {
  const ctx = useContext(QuoteContext);
  if (!ctx) throw new Error("useQuote must be used inside <QuoteProvider>");
  return ctx;
}
