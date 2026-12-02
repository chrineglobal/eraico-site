import { Navbar } from "@/components/sections/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { PillarsBento } from "@/components/sections/PillarsBento";
import { AudienceTabs } from "@/components/sections/AudienceTabs";
import { TrustMetrics } from "@/components/sections/TrustMetrics";
import { ContactSection } from "@/components/sections/ContactSection";
import { Footer } from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="top">
        <HeroSection />
        <PillarsBento />
        <AudienceTabs />
        <TrustMetrics />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
