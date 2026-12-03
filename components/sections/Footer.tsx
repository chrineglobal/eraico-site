"use client";

import Image from "next/image";
import { Globe, Mail, MapPin } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";

export function Footer({ home = "" }: { home?: string } = {}) {
  const { t } = useTranslation();
  const year = new Date().getFullYear();
  const links = [
    { href: `${home}#energy`, label: t.nav.energy },
    { href: `${home}#robotics`, label: t.nav.robotics },
    { href: `${home}#ai`, label: t.nav.ai },
    { href: `${home}#services`, label: t.nav.services },
    { href: `${home}#work`, label: t.nav.work },
    { href: `${home}#team`, label: t.nav.team },
    { href: "/blog/", label: t.nav.blog },
    { href: `${home}#contact`, label: t.nav.contact },
  ];

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          {/* Logo négatif blanc sur fond uni, avec zone de protection */}
          <div className="inline-block p-4">
            <Image src="/logos/eraico-white.svg" alt="ERAICO — Innovation Beyond Limits" width={180} height={102} className="h-auto w-[180px]" />
          </div>
          <p className="mt-4 max-w-sm leading-relaxed text-white/75">{t.footer.tagline}</p>
        </div>
        <nav aria-label={t.footer.links}>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-cyan">{t.footer.links}</p>
          <ul className="mt-5 space-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="inline-flex min-h-[40px] items-center text-white/85 hover:text-white">{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-cyan">{t.footer.contact}</p>
          <ul className="mt-5 space-y-4 text-white/85">
            <li className="flex items-center gap-3"><MapPin size={18} className="text-cyan" aria-hidden="true" />{t.contact.location}</li>
            <li className="flex items-center gap-3"><Mail size={18} className="text-cyan" aria-hidden="true" /><a href={`mailto:${t.contact.email}`} className="hover:text-white">{t.contact.email}</a></li>
            <li className="flex items-center gap-3"><Globe size={18} className="text-cyan" aria-hidden="true" />{t.footer.site}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm text-white/60 sm:px-8 md:flex-row md:items-center md:justify-between">
          <p>© {year} ERAICO. {t.footer.rights}</p>
          <p className="max-w-xl md:text-right">{t.footer.brand}</p>
        </div>
      </div>
    </footer>
  );
}
