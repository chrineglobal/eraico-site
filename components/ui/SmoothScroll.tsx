"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { motion, useScroll, useSpring } from "framer-motion";
import { useTranslation } from "@/lib/i18n/LanguageProvider";

declare global {
  interface Window { __lenis?: Lenis }
}

/** Défilement fluide (Lenis) + barre de progression de lecture. Désactivé si « mouvement réduit ». */
export function SmoothScroll() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const { settings } = useTranslation();
  const smooth = settings.animations.smooth;

  useEffect(() => {
    if (!smooth || window.location.pathname.startsWith("/admin")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), anchors: { offset: -84 }, smoothWheel: true });
    window.__lenis = lenis;
    let raf = 0;
    const loop = (time: number) => { lenis.raf(time); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); window.__lenis = undefined; };
  }, [smooth]);

  return <motion.div aria-hidden="true" style={{ scaleX }} className="fixed inset-x-0 top-0 z-[70] h-[3px] origin-left bg-gradient-to-r from-electric to-cyan" />;
}

/** À appeler à l'ouverture d'une fenêtre modale pour figer le défilement de la page. */
export function lockScroll(lock: boolean) {
  if (lock) window.__lenis?.stop(); else window.__lenis?.start();
}
