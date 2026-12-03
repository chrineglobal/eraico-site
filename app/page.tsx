import { Navbar } from "@/components/sections/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { ImpactGallery } from "@/components/sections/ImpactGallery";
import { PillarsBento } from "@/components/sections/PillarsBento";
import { DigitalServices } from "@/components/sections/DigitalServices";
import { WorkShowcase } from "@/components/sections/WorkShowcase";
import { AudienceTabs } from "@/components/sections/AudienceTabs";
import { TrustMetrics } from "@/components/sections/TrustMetrics";
import { CTABand } from "@/components/sections/CTABand";
import { TeamSection } from "@/components/sections/TeamSection";
import { FounderWord } from "@/components/sections/FounderWord";
import { ContactSection } from "@/components/sections/ContactSection";
import { Footer } from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="top">
        <HeroSection />
        <ImpactGallery />
        <FounderWord who="guia" />
        <PillarsBento />
        <FounderWord who="christian" reverse />
        <DigitalServices />
        <WorkShowcase />
        <FounderWord who="princewill" />
        <AudienceTabs />
        <TrustMetrics />
        <TeamSection />
        <CTABand />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
