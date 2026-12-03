import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { QuoteProvider } from "@/components/quote/QuoteProvider";
import { SmoothScroll } from "@/components/ui/SmoothScroll";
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
            __html: `(function(){var d=document.documentElement;try{var adm=location.pathname.indexOf('/admin')===0;var c={};try{c=(JSON.parse(localStorage.getItem('eraico-site')||'{}').settings)||{}}catch(e){}var l=localStorage.getItem('eraico-locale');if(l==='en'||l==='fr')d.lang=l;var t=localStorage.getItem('eraico-theme')||(c.theme&&c.theme!=='system'?c.theme:null);if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');var home=location.pathname==='/'||location.pathname==='/index.html';var nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};var internal=false;try{internal=!!document.referrer&&new URL(document.referrer).host===location.host&&nav.type!=='reload'}catch(e){}if(adm||!home||(c.animations&&c.animations.intro===false)||internal||nav.type==='back_forward')d.classList.add('intro-seen')}catch(e){}})()`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        {/* Animation de l'emblème à l'arrivée sur l'accueil (version douce si l'appareil demande moins d'animations) */}
        <div id="intro" aria-hidden="true">
          <svg className="ix-svg" viewBox="0 0 710 275" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <mask id="ix-mask" maskUnits="userSpaceOnUse" x="-20" y="-20" width="750" height="315">
                <path className="ix-reveal" d="M18 252 C70 190 120 100 160 62 C185 40 215 38 245 60 C300 105 360 175 430 215 C500 252 600 245 660 195 C705 155 700 70 640 35 C590 8 500 20 400 100" pathLength={1} fill="none" stroke="#fff" strokeWidth="78" strokeLinecap="round" strokeLinejoin="round" />
              </mask>
              <linearGradient id="ix-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#20A5F5" />
                <stop offset="100%" stopColor="#0866D9" />
              </linearGradient>
              <filter id="ix-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
              <mask id="ix-emb" maskUnits="userSpaceOnUse" x="0" y="0" width="710" height="275">
                <image href="/logos/eraico-emblem-white.svg" x="0" y="0" width="710" height="275" />
              </mask>
            </defs>
            <g className="ix-stage">
              <circle className="ix-ring2" cx="355" cy="137" r="250" pathLength={1} fill="none" stroke="#9FB3D1" strokeWidth="1.5" />
              <circle className="ix-ring" cx="355" cy="137" r="225" pathLength={1} fill="none" stroke="url(#ix-grad)" strokeWidth="3" strokeLinecap="round" />
              <path className="ix-trail" d="M18 252 C70 190 120 100 160 62 C185 40 215 38 245 60 C300 105 360 175 430 215 C500 252 600 245 660 195 C705 155 700 70 640 35 C590 8 500 20 400 100" pathLength={1} fill="none" stroke="#20A5F5" strokeWidth="10" strokeLinecap="round" filter="url(#ix-glow)" />
              <g mask="url(#ix-mask)">
                <image href="/logos/eraico-emblem-white.svg" x="0" y="0" width="710" height="275" />
                <g mask="url(#ix-emb)">
                  <rect className="ix-shine" x="0" y="0" width="710" height="275" fill="url(#ix-grad)" opacity="0.55" />
                </g>
              </g>
              <g className="ix-comet">
                <circle r="16" fill="#20A5F5" filter="url(#ix-glow)">
                  <animateMotion dur="1.6s" repeatCount="indefinite" path="M18 252 C70 190 120 100 160 62 C185 40 215 38 245 60 C300 105 360 175 430 215 C500 252 600 245 660 195 C705 155 700 70 640 35 C590 8 500 20 400 100" />
                </circle>
                <circle r="6" fill="#FFFFFF">
                  <animateMotion dur="1.6s" repeatCount="indefinite" path="M18 252 C70 190 120 100 160 62 C185 40 215 38 245 60 C300 105 360 175 430 215 C500 252 600 245 660 195 C705 155 700 70 640 35 C590 8 500 20 400 100" />
                </circle>
              </g>
            </g>
          </svg>
        </div>
        <LanguageProvider>
          <QuoteProvider>
            <SmoothScroll />
            {children}
          </QuoteProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
