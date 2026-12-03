"use client";

import { motion, type Variants } from "framer-motion";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { Portrait } from "@/components/ui/Portrait";
import { useReduced } from "@/lib/useReduced";

export function TeamSection() {
  const { t } = useTranslation();
  const reduce = useReduced();

  const item: Variants = {
    hidden: reduce ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.92, filter: "blur(8px)" },
    show: (i: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: { duration: 0.9, delay: i * 0.15, ease: [0.22, 1, 0.36, 1] },
    }),
  };
  const caption: Variants = {
    hidden: { opacity: 0, y: reduce ? 0 : 14 },
    show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 0.6, delay: 0.35 + i * 0.15 } }),
  };

  return (
    <section id="team" className="relative scroll-mt-20 overflow-hidden py-20 lg:py-28" aria-labelledby="team-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="eyebrow">{t.team.eyebrow}</p>
          <h2 id="team-title" className="h2 mt-3 text-ink">{t.team.title}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.team.lead}</p>
        </motion.div>

        <ul className="mx-auto mt-16 grid max-w-sm gap-x-10 gap-y-16 sm:max-w-5xl sm:grid-cols-2 lg:grid-cols-3">
          {t.team.members.map((m, i) => (
            <li key={m.name} className="text-center">
              <motion.div custom={i} variants={item} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }}>
                <Portrait src={m.photo} alt={`${m.name}, ${m.role}`} phase={i} />
              </motion.div>
              <motion.div custom={i} variants={caption} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }} className="mt-7">
                <h3 className="text-2xl font-semibold text-ink">{m.name}</h3>
                <p className="mt-2 text-xs font-medium uppercase tracking-[0.14em] text-accent">{m.role}</p>
              </motion.div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
