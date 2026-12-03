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
import { BlogTeaser } from "@/components/sections/BlogTeaser";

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
  blog: () => <BlogTeaser />,
  cta: () => <CTABand />,
  contact: () => <ContactSection />,
};

/** Rend les sections dans l'ordre et avec la visibilité choisis dans le tableau de bord. */
export function Sections() {
  const { settings } = useTranslation();
  const { order, hidden } = settings.sections;
  // Les sections ajoutées après l'enregistrement de l'ordre reprennent leur place par défaut.
  const keys = order.filter((k) => k in REGISTRY);
  DEFAULT_ORDER.forEach((k, i) => {
    if (keys.includes(k)) return;
    const prev = DEFAULT_ORDER.slice(0, i).reverse().find((x) => keys.includes(x));
    keys.splice(prev ? keys.indexOf(prev) + 1 : 0, 0, k);
  });
  return (
    <MotionConfig reducedMotion={settings.animations.reveal ? "user" : "always"}>
      {keys.filter((k) => !hidden.includes(k)).map((k) => (
        <div key={k} data-section={k}>{REGISTRY[k]()}</div>
      ))}
    </MotionConfig>
  );
}
