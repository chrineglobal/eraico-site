"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MessageCircle, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageProvider";
import { useQuote } from "@/components/quote/QuoteProvider";
import { ChatWidget } from "@/components/site/ChatWidget";

declare global {
  interface Window { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void }
}

/* ---------- Suivi intégré des visiteurs (sans cookie) ---------- */
function sid(): string {
  try {
    let s = sessionStorage.getItem("eraico-sid");
    if (!s) { s = Math.random().toString(36).slice(2, 12); sessionStorage.setItem("eraico-sid", s); }
    return s;
  } catch { return ""; }
}
function send(type: string, label = "") {
  if (window.location.pathname.startsWith("/admin")) return;
  const params = new URLSearchParams(window.location.search);
  const payload = JSON.stringify({
    type, label, sid: sid(), path: window.location.pathname + window.location.hash,
    ref: document.referrer, utm: params.get("utm_source") ?? "", lang: navigator.language,
    theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
  });
  const blob = new Blob([payload], { type: "application/json" });
  if (!navigator.sendBeacon?.("/api/track.php", blob)) {
    fetch("/api/track.php", { method: "POST", body: payload, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  }
  // Relais vers Google Analytics si configuré
  window.gtag?.("event", type, { event_label: label });
}

function Tracker() {
  useEffect(() => {
    send("pageview");
    const onTrack = (e: Event) => { const d = (e as CustomEvent<{ type: string; label?: string }>).detail; send(d.type, d.label ?? ""); };
    window.addEventListener("eraico:track", onTrack);

    // Clics sur les boutons et liens (libellé lisible)
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("a,button,[data-track]");
      if (!el || el.closest("[role=dialog]")) return;
      const label = (el.dataset.track || el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (label) send("click", label);
    };
    document.addEventListener("click", onClick, { capture: true });

    // Sections réellement vues (au moins 40 % visibles), une fois par session
    const seen = new Set<string>();
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        const k = (en.target as HTMLElement).dataset.section;
        if (en.isIntersecting && k && !seen.has(k)) { seen.add(k); send("section", k); }
      }
    }, { threshold: 0.4 });
    const observe = () => document.querySelectorAll<HTMLElement>("[data-section]").forEach((n) => io.observe(n));
    observe();
    const mo = new MutationObserver(observe);
    mo.observe(document.getElementById("top") ?? document.body, { childList: true });
    return () => { window.removeEventListener("eraico:track", onTrack); document.removeEventListener("click", onClick, { capture: true }); io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}

/* ---------- Google Analytics 4 & Meta Pixel ---------- */
function Integrations({ ga4, pixel }: { ga4: string; pixel: string }) {
  useEffect(() => {
    if (ga4 && /^G-[A-Z0-9]+$/.test(ga4) && !window.gtag) {
      const s = document.createElement("script");
      s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ga4}`;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() { window.dataLayer!.push(arguments); };
      window.gtag("js", new Date()); window.gtag("config", ga4, { anonymize_ip: true });
    }
    if (pixel && /^\d+$/.test(pixel) && !window.fbq) {
      const q: unknown[] = [];
      const fbq = ((...a: unknown[]) => { q.push(a); }) as Window["fbq"] & { queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
      Object.assign(fbq as object, { queue: q, loaded: true, version: "2.0", push: fbq });
      window.fbq = fbq;
      const s = document.createElement("script"); s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(s);
      window.fbq?.("init", pixel); window.fbq?.("track", "PageView");
    }
  }, [ga4, pixel]);
  return null;
}

/* ---------- Bannière d'annonce ---------- */
function Banner() {
  const { settings, locale } = useTranslation();
  const b = settings.banner;
  const [closed, setClosed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const text = b.text[locale];
  const show = b.enabled && !!text && !closed;

  useEffect(() => {
    try { if (sessionStorage.getItem("eraico-banner-closed") === text) setClosed(true); } catch { /* ignore */ }
  }, [text]);
  useEffect(() => {
    const h = show && ref.current ? ref.current.offsetHeight : 0;
    document.documentElement.style.setProperty("--banner-h", `${h}px`);
  }, [show, text]);

  if (!show) return null;
  const tone = b.style === "navy" ? "bg-navy text-white" : b.style === "cyan" ? "bg-cyan text-navy" : "bg-electric text-white";
  return (
    <div ref={ref} className={`fixed inset-x-0 top-0 z-[60] ${tone}`} role="region" aria-label="Annonce">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-12 py-2.5 text-center text-sm font-medium">
        <span>{text}</span>
        {b.link && (
          <a href={b.link} data-track={`Bannière : ${b.linkLabel[locale] || b.link}`} className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">
            {b.linkLabel[locale] || "→"} <ArrowRight size={14} aria-hidden="true" />
          </a>
        )}
      </div>
      <button
        type="button"
        aria-label={locale === "fr" ? "Fermer l'annonce" : "Close announcement"}
        onClick={() => { setClosed(true); try { sessionStorage.setItem("eraico-banner-closed", text); } catch { /* ignore */ } }}
        className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full hover:bg-white/15"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

/* ---------- Bouton WhatsApp flottant ---------- */
function WhatsApp() {
  const { settings, locale } = useTranslation();
  const w = settings.whatsapp;
  const number = w.number.replace(/[^\d]/g, "");
  if (!w.enabled || number.length < 8) return null;
  const href = `https://wa.me/${number}?text=${encodeURIComponent(w.message[locale] || "")}`;
  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-track="WhatsApp flottant"
      aria-label="WhatsApp"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1.5, type: "spring", stiffness: 260, damping: 18 }}
      className="fixed bottom-5 right-5 z-[55] inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_rgba(37,211,102,0.45)] transition-transform hover:scale-110"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-30" aria-hidden="true" />
      <MessageCircle size={26} className="relative" aria-hidden="true" />
    </motion.a>
  );
}

/* ---------- Fenêtre promotionnelle ---------- */
function Popup() {
  const { settings, locale } = useTranslation();
  const { open } = useQuote();
  const p = settings.popup;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!p.enabled || !p.title[locale]) return;
    try { if (sessionStorage.getItem("eraico-popup")) return; } catch { /* ignore */ }
    const id = window.setTimeout(() => { setVisible(true); try { sessionStorage.setItem("eraico-popup", "1"); } catch { /* ignore */ } }, Math.max(3, p.delay) * 1000);
    return () => window.clearTimeout(id);
  }, [p.enabled, p.delay, p.title, locale]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div className="fixed inset-0 z-[85] flex items-end justify-center p-4 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-navy/50 backdrop-blur-sm" onClick={() => setVisible(false)} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="popup-title"
            initial={{ y: 40, scale: 0.95 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            className="relative w-full max-w-md overflow-hidden rounded-[1.75rem] bg-navy p-8 text-white shadow-2xl"
          >
            <div className="grid-lines-dark absolute inset-0" aria-hidden="true" />
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-electric/50 blur-3xl" aria-hidden="true" />
            <button type="button" onClick={() => setVisible(false)} aria-label={locale === "fr" ? "Fermer" : "Close"} className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10">
              <X size={18} aria-hidden="true" />
            </button>
            <div className="relative">
              <h2 id="popup-title" className="pr-8 text-2xl font-semibold leading-snug">{p.title[locale]}</h2>
              {p.text[locale] && <p className="mt-3 leading-relaxed text-white/80">{p.text[locale]}</p>}
              <button
                type="button"
                data-track="Popup : devis"
                onClick={() => { setVisible(false); open(); }}
                className="mt-7 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-electric px-6 font-semibold text-white transition-colors hover:bg-cyan hover:text-navy"
              >
                {p.cta[locale] || "OK"} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SiteExtras() {
  const { settings } = useTranslation();
  return (
    <>
      <Tracker />
      <Integrations ga4={settings.integrations.ga4} pixel={settings.integrations.metaPixel} />
      <Banner />
      {settings.chatbot?.enabled ? <ChatWidget /> : <WhatsApp />}
      <Popup />
    </>
  );
}
