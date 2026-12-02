import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { translations } from "@/lib/i18n/translations";
import "./globals.css";

// Montserrat (variable 300–700), auto-hébergée pour éviter tout appel externe au chargement.
const montserrat = localFont({
  src: "./fonts/Montserrat-Variable.ttf",
  weight: "300 700",
  style: "normal",
  display: "swap",
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  title: translations.fr.meta.title,
  description: translations.fr.meta.description,
  openGraph: {
    title: translations.fr.meta.title,
    description: translations.fr.meta.description,
    siteName: "ERAICO",
    locale: "fr_CM",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#071B3B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={montserrat.variable} suppressHydrationWarning>
      <head>
        {/* Applique la langue mémorisée avant l'hydratation */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;try{var l=localStorage.getItem('eraico-locale');if(l==='en'||l==='fr')d.lang=l;var t=localStorage.getItem('eraico-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');if(sessionStorage.getItem('eraico-intro'))d.classList.add('intro-seen');else sessionStorage.setItem('eraico-intro','1')}catch(e){}})()`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        {/* Animation du logo au chargement : une fois par session, désactivée si mouvement réduit */}
        <div id="intro" aria-hidden="true">
          <div className="intro-inner">
            <div className="intro-emblem-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="intro-emblem" src="/logos/eraico-emblem-white.svg" alt="" />
              <span className="intro-shine" />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="intro-word" src="/logos/eraico-logotype-white.svg" alt="" />
            <div className="intro-bar"><span /></div>
          </div>
        </div>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
