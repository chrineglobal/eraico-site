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
    <html lang="fr" className={montserrat.variable}>
      <head>
        {/* Applique la langue mémorisée avant l'hydratation */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var l=localStorage.getItem('eraico-locale');if(l==='en'||l==='fr')document.documentElement.lang=l}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
