"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { useReduced } from "@/lib/useReduced";

export interface PostCard {
  slug: string; url: string; title: string; excerpt: string; cover: string; cover_alt: string;
  category: string; lang: string; published_at: string; minutes: number; author: string;
}

export function formatDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Trois derniers articles du blog sur l'accueil (masqué tant que le blog est vide). */
export function BlogTeaser() {
  const { t, locale } = useTranslation();
  const reduce = useReduced();
  const [posts, setPosts] = useState<PostCard[] | null>(null);

  useEffect(() => {
    fetch("/api/seo.php?f=feed&limit=3")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPosts(d?.items ?? []))
      .catch(() => setPosts([]));
  }, []);

  if (!posts || posts.length === 0) return null;

  return (
    <section id="blog" className="scroll-mt-20 py-20 lg:py-28" aria-labelledby="blog-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow">{t.blog.eyebrow}</p>
            <h2 id="blog-title" className="h2 mt-3 text-ink">{t.blog.latest}</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.blog.lead}</p>
          </div>
          <a href="/blog/" className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-line px-6 font-semibold text-ink transition-colors hover:border-electric hover:text-accent">
            {t.blog.all} <ArrowRight size={18} aria-hidden="true" />
          </a>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {posts.map((p, i) => (
            <motion.article
              key={p.slug}
              initial={reduce ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-card transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_70px_rgba(7,27,59,0.14)]"
            >
              <div className="aspect-[16/9] overflow-hidden bg-surface">
                {p.cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.cover} alt={p.cover_alt} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-6">
                {p.category && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{p.category}</p>}
                <h3 className="mt-2 text-lg font-semibold leading-snug text-ink">
                  <a href={p.url} className="after:absolute after:inset-0">{p.title}</a>
                </h3>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">{p.excerpt}</p>
                <p className="mt-auto pt-5 text-xs text-muted">
                  <time dateTime={p.published_at}>{formatDate(p.published_at, locale)}</time> · {p.minutes} {t.blog.read}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
