"use client";

import { useEffect, useState } from "react";
import { useReducedMotionConfig } from "framer-motion";

/**
 * Préférence « réduire les animations », sans casser l'hydratation :
 * le premier rendu est identique à celui du serveur (false), puis la vraie valeur s'applique.
 */
export function useReduced(): boolean {
  const pref = useReducedMotionConfig();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? !!pref : false;
}
