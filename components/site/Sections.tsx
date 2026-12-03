"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { DEFAULT_ORDER, useTranslation, type SectionKey } from "@/lib/i18n/LanguageProvider";
import { HeroSection } from "@/components/sections/HeroSection";
import { ImpactGallery } from "@/components/sections/ImpactGallery";
import { PillarsBento } from "@/components/sections/PillarsBento";
import { DigitalServices } from "@/components/sections/DigitalServices";
import { WorkShowcase } from "@/components/sections/WorkShowcase";
import { AudienceTabs } from "@/components/sections/AudienceTabs";
import { TrustMetrics } from "@/components/sections/TrustMetrics";
import { CTABand } from "@/components/sections/CTABand";
import { ContactSection } from "@/components/sections/ContactSection";
import { TeamSection } from "@/components/sections/TeamSection";
import { FounderWord } from "@/components/sections/FounderWord";

const REGISTRY: Record<SectionKey, () => ReactNode> = {
  hero: () => <HeroSection />,
  impact: () => <ImpactGallery />,
  founder_guia: () => <FounderWord who="guia" />,
  pillars: () => <PillarsBento />,
  founder_christian: () => <FounderWord who="christian" reverse />,
  services: () => <DigitalServices />,
  work: () => <WorkShowcase />,
  founder_princewill: () => <FounderWord who="princewill" />,
  audience: () => <AudienceTabs />,
  trust: () => <TrustMetrics />,
  team: () => <TeamSection />,
  cta: () => <CTABand />,
  contact: () => <ContactSection />,
};

/** Rend les sections dans l'ordre et avec la visibilité choisis dans le tableau de bord. */
export function Sections() {
  const { settings } = useTranslation();
  const { order, hidden } = settings.sections;
  // Les sections absentes de l'ordre enregistré (ajoutées plus tard) sont placées à la fin.
  const keys = [...order.filter((k) => k in REGISTRY), ...DEFAULT_ORDER.filter((k) => !order.includes(k))];
  return (
    <MotionConfig reducedMotion={settings.animations.reveal ? "user" : "always"}>
      {keys.filter((k) => !hidden.includes(k)).map((k) => (
        <div key={k} data-section={k}>{REGISTRY[k]()}</div>
      ))}
    </MotionConfig>
  );
}
