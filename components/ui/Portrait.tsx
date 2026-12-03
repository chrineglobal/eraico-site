"use client";

/* eslint-disable @next/next/no-img-element */
import { motion } from "framer-motion";
import { useReduced } from "@/lib/useReduced";

/**
 * Portrait détouré dans un cadre rond gris clair : le buste est contenu dans le cercle,
 * la tête dépasse par le haut. Toutes les photos partagent le même cadre (800 × 780),
 * le même placement de tête et la même échelle, pour une symétrie parfaite.
 *
 * Géométrie (en % du cadre 800 × 780) : cercle Ø 640 centré en (400, 460).
 */
const MASK = {
  maskImage: "radial-gradient(40% 41.03% at 50% 58.97%, #000 99.3%, transparent 100%), linear-gradient(#000, #000)",
  WebkitMaskImage: "radial-gradient(40% 41.03% at 50% 58.97%, #000 99.3%, transparent 100%), linear-gradient(#000, #000)",
  maskSize: "100% 100%, 37.5% 58.97%",
  WebkitMaskSize: "100% 100%, 37.5% 58.97%",
  maskPosition: "0 0, 50% 0",
  WebkitMaskPosition: "0 0, 50% 0",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
} as const;

interface PortraitProps {
  src: string;
  alt: string;
  /** Décalage de l'animation d'orbite, pour que les cadres ne tournent pas à l'unisson */
  phase?: number;
  className?: string;
  priority?: boolean;
}

export function Portrait({ src, alt, phase = 0, className = "", priority = false }: PortraitProps) {
  const reduce = useReduced();
  return (
    <div className={`group/portrait relative aspect-[800/780] w-full ${className}`}>
      {/* Anneau décoratif animé autour du cercle */}
      <svg viewBox="0 0 800 780" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={`ring-${phase}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#20A5F5" />
            <stop offset="100%" stopColor="#0866D9" />
          </linearGradient>
        </defs>
        <motion.g
          style={{ transformOrigin: "400px 460px", transformBox: "view-box" }}
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 28, ease: "linear", repeat: Infinity, delay: -phase * 7 }}
        >
          <circle cx="400" cy="460" r="352" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 12" className="text-line" />
          <path d="M 400 108 A 352 352 0 0 1 752 460" fill="none" stroke={`url(#ring-${phase})`} strokeWidth="4" strokeLinecap="round" />
          <circle cx="752" cy="460" r="9" fill="#20A5F5" />
        </motion.g>
      </svg>

      {/* Cercle gris clair */}
      <div className="absolute bottom-0 left-[10%] top-[17.95%] w-[80%] rounded-full bg-[#EEF2F8] shadow-[inset_0_-30px_60px_rgba(7,27,59,0.06)] transition-transform duration-700 ease-out group-hover/portrait:scale-[1.03] dark:bg-[#1A3157]" />

      {/* Portrait masqué : buste dans le cercle, tête libre au-dessus */}
      <img
        src={src}
        alt={alt}
        width={800}
        height={780}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        style={MASK}
        className="absolute inset-0 h-full w-full object-contain transition-transform duration-700 ease-out group-hover/portrait:-translate-y-2"
      />
    </div>
  );
}
