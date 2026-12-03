"use client";

import { motion } from "framer-motion";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { Photo, PHOTOS } from "@/components/ui/Photo";
import { useReduced } from "@/lib/useReduced";

type CaptionKey = "city" | "solar" | "grid" | "drone" | "code";

const TILES: { key: CaptionKey; id: number; cls: string; sizes: string }[] = [
  { key: "city", id: PHOTOS.yaounde, cls: "sm:col-span-2 lg:col-span-2 lg:row-span-2 min-h-[320px] lg:min-h-[520px]", sizes: "(min-width:1024px) 50vw, 100vw" },
  { key: "solar", id: PHOTOS.solarTower, cls: "min-h-[250px]", sizes: "(min-width:1024px) 25vw, 50vw" },
  { key: "grid", id: PHOTOS.substation, cls: "min-h-[250px]", sizes: "(min-width:1024px) 25vw, 50vw" },
  { key: "drone", id: PHOTOS.droneCrops, cls: "min-h-[250px]", sizes: "(min-width:1024px) 25vw, 50vw" },
  { key: "code", id: PHOTOS.codingLab, cls: "min-h-[250px]", sizes: "(min-width:1024px) 25vw, 50vw" },
];

export function ImpactGallery() {
  const { t } = useTranslation();
  const reduce = useReduced();

  return (
    <section className="relative py-20 lg:py-28" aria-labelledby="impact-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow">{t.impact.eyebrow}</p>
            <h2 id="impact-title" className="h2 mt-3 text-ink">{t.impact.title}</h2>
            <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted">{t.impact.lead}</p>
          </div>
          <div className="rounded-3xl border border-line bg-card p-6 sm:p-7">
            <p className="text-5xl font-bold tracking-tight text-accent">{t.impact.statValue}</p>
            <p className="mt-2 leading-relaxed text-ink">{t.impact.statLabel}</p>
            <a
              href="https://ember-energy.org/app/uploads/2026/08/Report-PDF-The-take-off-in-African-solar-that-official-statistics-cant-yet-see.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-xs font-medium text-muted underline-offset-4 hover:underline"
            >
              {t.impact.statSource}
            </a>
          </div>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TILES.map((tile, i) => (
            <motion.figure
              key={tile.key}
              initial={reduce ? false : { opacity: 0, y: 30, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              className={`group relative overflow-hidden rounded-3xl bg-navy ${tile.cls}`}
            >
              <div className="absolute inset-0">
                <Photo id={tile.id} alt={t.impact.captions[tile.key]} sizes={tile.sizes} className="transition-transform duration-[1.2s] ease-out group-hover:scale-105" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" aria-hidden="true" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5 text-sm font-semibold text-white sm:p-6 sm:text-base">
                {t.impact.captions[tile.key]}
              </figcaption>
            </motion.figure>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">Photos : Pexels</p>
      </div>
    </section>
  );
}
