"use client";

import { useEffect, useState } from "react";
import { Rss } from "lucide-react";
import { Navbar } from "@/components/sections/Navbar";
import { Footer } from "@/components/sections/Footer";
import { SiteExtras } from "@/components/site/SiteExtras";
import { useTranslation } from "@/lib/i18n/LanguageProvider";

/**
 * Coquille des pages du blog. Le contenu (liste ou article) est rendu par PHP dans #ssr
 * pour que les moteurs de recherche reçoivent le HTML complet ; React n'y touche pas.
 */
let serverHtml: string | null = null;
function readServerHtml() {
  if (serverHtml === null && typeof document !== "undefined") serverHtml = document.getElementById("ssr")?.innerHTML ?? "";
  return serverHtml ?? "";
}

export function BlogShell({ kind }: { kind: "index" | "post" }) {
  const { t } = useTranslation();
  // Le HTML livré par le serveur est relu avant l'hydratation pour que React le conserve à l'identique.
  const [html] = useState(readServerHtml);

  useEffect(() => {
    // Titre et description fournis par le serveur (Next.js remet les siens à l'hydratation).
    const apply = () => {
      try {
      const m = JSON.parse(document.getElementById("page-meta")?.textContent || "null") as { title?: string; description?: string } | null;
      if (m?.title) document.title = m.title;
      if (m?.description) document.querySelector('meta[name="description"]')?.setAttribute("content", m.description);
      } catch { /* gabarit sans données */ }
    };
    apply();
    // Next.js peut réappliquer ses métadonnées juste après l'hydratation : on réaffirme celles du serveur.
    const timers = [100, 600, 1500].map((d) => setTimeout(apply, d));

    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest?.("[data-copy]") as HTMLElement | null;
      if (!btn) return;
      navigator.clipboard?.writeText(btn.dataset.copy || window.location.href).then(() => {
        const prev = btn.textContent;
        btn.textContent = "✓";
        btn.setAttribute("aria-label", t.blog.copied);
        setTimeout(() => { btn.textContent = prev; }, 1600);
      }).catch(() => {});
    };
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("click", onClick); timers.forEach(clearTimeout); };
  }, [t.blog.copied]);

  return (
    <>
      <SiteExtras />
      <Navbar home="/" />
      <main id="top" className="pt-[calc(76px+var(--banner-h,0px))]">
        {kind === "index" && (
          <header className="relative overflow-hidden border-b border-line bg-surface/60">
            <div className="grid-lines absolute inset-0 opacity-60" aria-hidden="true" />
            <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
              <p className="eyebrow">{t.blog.eyebrow}</p>
              <h1 className="h1 mt-3 max-w-3xl text-ink">{t.blog.title}</h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{t.blog.lead}</p>
              <a href="/rss.xml" className="mt-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-accent hover:underline">
                <Rss size={16} aria-hidden="true" /> RSS
              </a>
            </div>
          </header>
        )}
        <div id="ssr" dangerouslySetInnerHTML={{ __html: html }} suppressHydrationWarning />
      </main>
      <Footer home="/" />
    </>
  );
}
