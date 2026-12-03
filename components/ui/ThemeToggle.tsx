"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { track, useTranslation } from "@/lib/i18n/LanguageProvider";

const KEY = "eraico-theme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    track("theme", next ? "dark" : "light");
    try {
      localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  const label = dark ? t.nav.themeLight : t.nav.themeDark;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface ${className}`}
    >
      {dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
    </button>
  );
}
