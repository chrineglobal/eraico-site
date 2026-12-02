"use client";

/* eslint-disable @next/next/no-img-element */
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useTranslation } from "@/lib/i18n/LanguageProvider";

// Un carré de couleur de la marque par membre (bleu électrique, bleu nuit, bleu clair).
const SQUARES = ["bg-electric", "bg-navy dark:bg-[#123566]", "bg-cyan"];

export function TeamSection() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();

  const card: Variants = {
    hidden: {},
    show: (i: number) => ({ transition: { staggerChildren: 0.12, delayChildren: i * 0.18 } }),
  };
  const square: Variants = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1 } }
    : { hidden: { scaleY: 0, opacity: 0 }, show: { scaleY: 1, opacity: 1, transition: { duration: 0.7, ease: [0.76, 0, 0.24, 1] } } };
  const person: Variants = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1 } }
    : { hidden: { y: 90, opacity: 0, filter: "blur(6px)" }, show: { y: 0, opacity: 1, filter: "blur(0px)", transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } } };
  const text: Variants = reduce
    ? { hidden: { opacity: 0 }, show: { opacity: 1 } }
    : { hidden: { y: 16, opacity: 0 }, show: { y: 0, opacity: 1, transition: { duration: 0.5 } } };

  return (
    <section id="team" className="scroll-mt-20 py-20 lg:py-28" aria-labelledby="team-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{t.team.eyebrow}</p>
          <h2 id="team-title" className="h2 mt-3 text-ink">{t.team.title}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.team.lead}</p>
        </div>

        <ul className="mx-auto mt-16 grid max-w-sm sm:max-w-5xl gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {t.team.members.map((m, i) => (
            <motion.li
              key={m.name}
              custom={i}
              variants={card}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-80px" }}
              className="group"
            >
              {/* Cadre au format identique pour tous : portrait détouré qui dépasse du carré de couleur */}
              <div className="relative aspect-[8/9] w-full">
                <motion.div
                  variants={square}
                  style={{ transformOrigin: "bottom" }}
                  className={`absolute inset-x-0 bottom-0 top-[24%] overflow-hidden ${SQUARES[i % SQUARES.length]} transition-transform duration-500 group-hover:-translate-y-1`}
                >
                  <div className="grid-lines-dark absolute inset-0 opacity-60" aria-hidden="true" />
                  <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/15 blur-2xl transition-transform duration-700 group-hover:scale-150" aria-hidden="true" />
                </motion.div>

                <motion.div variants={person} className="absolute inset-0 overflow-hidden [clip-path:inset(-20%_0_0_0)]">
                  {m.photo ? (
                    <img
                      src={m.photo}
                      alt={`${m.name}, ${m.role}`}
                      width={800}
                      height={900}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain object-bottom drop-shadow-[0_20px_30px_rgba(7,27,59,0.25)] transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="relative h-full w-full">
                      <img src="/team/placeholder.webp" alt="" aria-hidden="true" width={800} height={900} className="h-full w-full object-contain object-bottom opacity-90 dark:opacity-40" />
                      <span className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-navy">
                        {t.team.soon}
                      </span>
                    </div>
                  )}
                </motion.div>
              </div>

              <motion.div variants={text} className="mt-6">
                <h3 className="text-2xl font-semibold text-ink">{m.name}</h3>
                <p className="mt-1.5 text-xs font-medium uppercase tracking-[0.14em] text-muted">{m.role}</p>
              </motion.div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
