import { Navbar } from "@/components/sections/Navbar";
import { Footer } from "@/components/sections/Footer";
import { Sections } from "@/components/site/Sections";
import { SiteExtras } from "@/components/site/SiteExtras";

export default function Home() {
  return (
    <>
      <SiteExtras />
      <Navbar />
      <main id="top">
        <Sections />
      </main>
      <Footer />
    </>
  );
}
