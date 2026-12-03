"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { defaultWorks, type MockKind } from "@/lib/works";
import { useReduced } from "@/lib/useReduced";

/** Maquettes d'interface stylisées (aux couleurs ERAICO) illustrant chaque type de produit. */
function Mock({ kind }: { kind: MockKind }) {
  if (kind === "mobile") {
    return (
      <div className="flex h-full items-end justify-center gap-4 pt-6">
        {[0, 1].map((n) => (
          <div key={n} className={`w-[42%] max-w-[150px] rounded-[22px] border-4 border-navy bg-white p-2 shadow-xl ${n ? "translate-y-6" : ""}`}>
            <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-navy/80" />
            <div className="rounded-xl bg-electric p-2">
              <div className="h-2 w-16 rounded bg-white/80" />
              <div className="mt-1.5 h-1.5 w-10 rounded bg-white/50" />
            </div>
            {n === 0 ? (
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-10 rounded-lg bg-mist" />
                ))}
              </div>
            ) : (
              <div className="mt-2 flex flex-col items-center gap-1.5 rounded-lg bg-mist p-2">
                <div className="grid h-14 w-14 grid-cols-4 gap-0.5 bg-white p-1">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <span key={i} className={(i * 7) % 3 ? "bg-navy" : "bg-white"} />
                  ))}
                </div>
                <div className="h-1.5 w-12 rounded bg-navy/40" />
              </div>
            )}
            <div className="mt-2 h-6 rounded-full bg-navy" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="mx-4 mt-6 overflow-hidden rounded-t-xl border border-b-0 border-navy/10 bg-white shadow-2xl sm:mx-8">
      <div className="flex items-center gap-1.5 border-b border-mist bg-mist/70 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-navy/25" />
        <span className="h-2 w-2 rounded-full bg-navy/25" />
        <span className="h-2 w-2 rounded-full bg-navy/25" />
        <span className="ml-3 h-3 flex-1 rounded bg-white" />
      </div>
      {kind === "dashboard" && (
        <div className="flex h-44">
          <div className="w-14 space-y-2 bg-navy p-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={`h-2 rounded ${i === 1 ? "bg-cyan" : "bg-white/30"}`} />
            ))}
          </div>
          <div className="flex-1 space-y-2 p-3">
            <div className="grid grid-cols-3 gap-2">
              {["bg-electric", "bg-cyan", "bg-navy"].map((c) => (
                <div key={c} className="rounded-lg bg-mist p-2">
                  <div className={`h-1.5 w-8 rounded ${c}`} />
                  <div className="mt-1.5 h-3 w-12 rounded bg-navy/70" />
                </div>
              ))}
            </div>
            <div className="flex h-16 items-end gap-1 rounded-lg bg-mist p-2">
              {[40, 65, 50, 80, 60, 90, 72, 95].map((h, i) => (
                <div key={i} className="flex-1 rounded-sm bg-electric" style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="space-y-1">
              {[0, 1].map((i) => (
                <div key={i} className="h-2 rounded bg-mist" />
              ))}
            </div>
          </div>
        </div>
      )}
      {kind === "market" && (
        <div className="h-44 p-3">
          <div className="flex gap-2">
            <div className="h-6 flex-1 rounded-full bg-mist" />
            <div className="h-6 w-16 rounded-full bg-electric" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-lg border border-mist p-2">
                <div className="h-7 w-7 rounded-full bg-navy/80" />
                <div className="mt-2 h-1.5 w-full rounded bg-navy/60" />
                <div className="mt-1 h-1.5 w-2/3 rounded bg-mist" />
                <div className="mt-2 h-4 rounded bg-cyan/70" />
              </div>
            ))}
          </div>
        </div>
      )}
      {kind === "website" && (
        <div className="h-44">
          <div className="bg-navy px-4 py-5">
            <div className="h-2.5 w-28 rounded bg-white/90" />
            <div className="mt-2 h-2 w-40 rounded bg-white/40" />
            <div className="mt-3 h-5 w-20 rounded-full bg-electric" />
          </div>
          <div className="grid grid-cols-3 gap-2 p-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-mist" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function WorkShowcase() {
  const { t, locale, settings } = useTranslation();
  const reduce = useReduced();
  const works = (settings.works ?? defaultWorks()).filter((w) => !w.hidden);
  if (works.length === 0) return null;

  return (
    <section id="work" className="scroll-mt-20 py-20 lg:py-28" aria-labelledby="work-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="eyebrow">{t.work.eyebrow}</p>
          <h2 id="work-title" className="h2 mt-3 text-ink">{t.work.title}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.work.lead}</p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {works.map((w, i) => {
            const p = { ...w, category: w.category[locale] || w.category.fr, text: w.text[locale] || w.text.fr };
            const live = p.status === "live";
            const Wrapper = p.url ? "a" : "div";
            return (
              <motion.div
                key={p.id}
                initial={reduce ? false : { opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.65, delay: (i % 2) * 0.12, ease: [0.22, 1, 0.36, 1] }}
              >
                <Wrapper
                  {...(p.url ? { href: p.url, target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group block overflow-hidden rounded-3xl border border-line bg-card transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_70px_rgba(7,27,59,0.15)]"
                >
                  <div className="relative h-60 overflow-hidden bg-gradient-to-br from-electric via-electric to-navy">
                    <div className="grid-lines-dark absolute inset-0" aria-hidden="true" />
                    <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan/40 blur-3xl" aria-hidden="true" />
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt={`${p.name} — ${p.category}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                    ) : (
                      <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]" aria-hidden="true">
                        <Mock kind={p.mock} />
                      </div>
                    )}
                    <span className={`absolute left-5 top-5 rounded-full px-3 py-1 text-xs font-semibold ${live ? "bg-white text-navy" : "bg-cyan text-navy"}`}>
                      {live ? "● " : ""}
                      {t.work.status[p.status]}
                    </span>
                  </div>
                  <div className="p-7">
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{p.category}</p>
                    <div className="mt-2 flex items-center justify-between gap-4">
                      <h3 className="text-2xl font-semibold text-ink">{p.name}</h3>
                      {p.url && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent">
                          {t.work.visit}
                          <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <p className="mt-3 leading-relaxed text-muted">{p.text}</p>
                    <ul className="mt-5 flex flex-wrap gap-2">
                      {p.tags.map((tag) => (
                        <li key={tag} className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink">{tag}</li>
                      ))}
                    </ul>
                  </div>
                </Wrapper>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
