"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ExternalLink, FileText, Phone, RotateCcw, Send, X } from "lucide-react";
import { track, useTranslation } from "@/lib/i18n/LanguageProvider";
import { useQuote } from "@/components/quote/QuoteProvider";
import { lockScroll } from "@/components/ui/SmoothScroll";

const FALLBACK_PHONE = "+237671812905";

type Action = { type: "whatsapp" | "call" | "quote" | "link"; label: string; url?: string };
type Chip = { id: string; label: string };
type Msg = { role: "user" | "bot"; text: string; actions?: Action[]; suggestions?: Chip[] };

const UI = {
  fr: {
    status: "En ligne · répond instantanément", placeholder: "Écrivez votre question…", send: "Envoyer", close: "Fermer l'assistant", open: "Ouvrir l'assistant ERAICO",
    team: "Parler à l'équipe sur WhatsApp", privacy: "Les échanges sont enregistrés pour améliorer nos réponses.", error: "Connexion impossible pour le moment. Notre équipe reste joignable sur WhatsApp.",
    welcome: "Bonjour 👋 Je suis l'assistant ERAICO. Je réponds à vos questions sur nos solutions en énergie, robotique, IA et nos services numériques. Comment puis-je vous aider ?",
    teaser: "Une question sur nos services ? Je vous réponds tout de suite.", typing: "L'assistant écrit…", reset: "Nouvelle conversation",
    chips: [["services", "Vos services"], ["price", "Combien ça coûte ?"], ["energy", "Énergie solaire"], ["web", "Site web"], ["software", "Logiciel de gestion"], ["human", "Parler à l'équipe"]],
    wa: (q: string) => `Bonjour ERAICO 👋\nJe viens de votre site web et je souhaite échanger avec votre équipe.${q ? `\n\nMa demande : ${q}` : ""}`,
  },
  en: {
    status: "Online · replies instantly", placeholder: "Type your question…", send: "Send", close: "Close the assistant", open: "Open the ERAICO assistant",
    team: "Talk to the team on WhatsApp", privacy: "Conversations are recorded to improve our answers.", error: "Unable to connect right now. Our team is still reachable on WhatsApp.",
    welcome: "Hi 👋 I'm the ERAICO assistant. I can answer your questions about our energy, robotics and AI solutions and our digital services. How can I help?",
    teaser: "A question about our services? I can answer right away.", typing: "The assistant is typing…", reset: "New conversation",
    chips: [["services", "Your services"], ["price", "How much does it cost?"], ["energy", "Solar energy"], ["web", "Website"], ["software", "Management software"], ["human", "Talk to the team"]],
    wa: (q: string) => `Hello ERAICO 👋\nI'm coming from your website and would like to talk to your team.${q ? `\n\nMy request: ${q}` : ""}`,
  },
};

function sid(): string {
  try {
    let s = sessionStorage.getItem("eraico-sid");
    if (!s) { s = Math.random().toString(36).slice(2, 12); sessionStorage.setItem("eraico-sid", s); }
    return s;
  } catch { return Math.random().toString(36).slice(2, 12); }
}

function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.39 9.39 0 0 1-1.44-5.01c0-5.2 4.23-9.42 9.44-9.42 2.52 0 4.89.98 6.67 2.77a9.36 9.36 0 0 1 2.76 6.66c0 5.2-4.24 9.42-9.44 9.42zm8.03-17.45A11.3 11.3 0 0 0 12.05.72C5.79.72.7 5.8.7 12.05c0 2 .52 3.95 1.52 5.67L.6 23.28l5.7-1.5a11.33 11.33 0 0 0 5.75 1.47h.01c6.25 0 11.34-5.08 11.34-11.33 0-3.03-1.18-5.87-3.32-8.01z" />
    </svg>
  );
}

/** Assistant du site : répond sur les offres et passe la main à l'équipe sur WhatsApp. */
export function ChatWidget() {
  const { settings, locale } = useTranslation();
  const { open: openQuote } = useQuote();
  const cfg = settings.chatbot;
  const ui = UI[locale];
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [misses, setMisses] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const number = (settings.whatsapp.number || FALLBACK_PHONE).replace(/[^\d]/g, "");
  const welcome = cfg.welcome[locale] || ui.welcome;

  // Conversation conservée pendant la visite
  useEffect(() => {
    try { const s = sessionStorage.getItem("eraico-chat"); if (s) setMsgs(JSON.parse(s)); } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    try { if (msgs.length) sessionStorage.setItem("eraico-chat", JSON.stringify(msgs.slice(-40))); } catch { /* ignore */ }
    requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }));
  }, [msgs, busy]);

  // Bulle d'invitation, une fois par visite
  useEffect(() => {
    if (!cfg.enabled) return;
    try { if (sessionStorage.getItem("eraico-chat-teased")) return; } catch { /* ignore */ }
    const id = window.setTimeout(() => { setTeaser(true); try { sessionStorage.setItem("eraico-chat-teased", "1"); } catch { /* ignore */ } }, Math.max(4, cfg.teaserDelay || 12) * 1000);
    return () => window.clearTimeout(id);
  }, [cfg.enabled, cfg.teaserDelay]);

  // Plein écran sur mobile : bloque le défilement de la page
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 639px)").matches;
    if (open && mobile) { lockScroll(true); return () => lockScroll(false); }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => field.current?.focus(), 250);
    return () => { window.removeEventListener("keydown", onKey); window.clearTimeout(t); };
  }, [open]);

  const waHref = useCallback(() => {
    const asked = msgs.filter((m) => m.role === "user").slice(-2).map((m) => m.text).join(" / ").slice(0, 400);
    const text = asked ? ui.wa(asked) : settings.whatsapp.message[locale] || ui.wa("");
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }, [msgs, number, ui, settings.whatsapp.message, locale]);

  const logEvent = (type: string) => {
    track(`chat_${type}`, type);
    fetch("/api/chat.php?action=event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sid: sid(), type, lang: locale }), keepalive: true }).catch(() => {});
  };

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setInput(""); setTeaser(false);
    const history = msgs.slice(-10).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    track("chat_message", q.slice(0, 60));
    const started = Date.now();
    let reply: Msg;
    try {
      const r = await fetch("/api/chat.php?action=message", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sid: sid(), message: q, lang: locale, history, misses, path: window.location.pathname }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.message || "error");
      if (d.intent === "unknown") setMisses((n) => n + 1); else setMisses(0);
      reply = { role: "bot", text: d.text, actions: d.actions, suggestions: d.suggestions };
    } catch (e) {
      const m = (e as Error).message;
      reply = { role: "bot", text: m && m !== "error" && !m.includes("JSON") ? m : ui.error, actions: [{ type: "whatsapp", label: ui.team }] };
    }
    // Petit délai pour une conversation naturelle
    const wait = Math.max(0, 650 - (Date.now() - started));
    window.setTimeout(() => { setMsgs((m) => [...m, reply]); setBusy(false); }, wait);
  };

  const onSubmit = (e: FormEvent) => { e.preventDefault(); ask(input); };
  const toggle = (v: boolean) => { setOpen(v); setTeaser(false); if (v) track("chat_open", "Assistant"); };
  const reset = () => { setMsgs([]); setMisses(0); try { sessionStorage.removeItem("eraico-chat"); } catch { /* ignore */ } };

  if (!cfg.enabled) return null;

  const lastBot = [...msgs].reverse().find((m) => m.role === "bot");
  const chips: Chip[] = msgs.length === 0 ? ui.chips.map(([id, label]) => ({ id, label })) : (lastBot?.suggestions ?? []);

  return (
    <>
      {/* Lanceur */}
      <AnimatePresence>
        {!open && (
          <motion.div className="fixed bottom-5 right-5 z-[60] flex items-end gap-3" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.4 }}>
            <AnimatePresence>
              {teaser && (
                <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6 }} className="relative mb-2 max-w-[240px] rounded-2xl rounded-br-md border border-line bg-card p-4 pr-8 text-sm leading-snug text-ink shadow-[0_18px_40px_rgba(7,27,59,0.18)]">
                  <button type="button" onClick={() => toggle(true)} className="text-left">{cfg.teaser[locale] || ui.teaser}</button>
                  <button type="button" onClick={() => setTeaser(false)} aria-label={ui.close} className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-surface"><X size={14} /></button>
                </motion.div>
              )}
            </AnimatePresence>
            <button type="button" onClick={() => toggle(true)} aria-label={ui.open} aria-expanded={open} className="group relative inline-flex h-16 w-16 items-center justify-center rounded-full bg-electric text-white shadow-[0_14px_34px_rgba(8,102,217,0.45)] transition-transform hover:scale-105">
              <span className="absolute inset-0 animate-ping rounded-full bg-electric opacity-25 motion-reduce:hidden" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logos/eraico-emblem-white.svg" alt="" className="relative h-8 w-8 object-contain transition-transform duration-500 group-hover:rotate-[20deg]" />
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-page bg-[#25D366]" aria-hidden="true"><span className="h-1.5 w-1.5 rounded-full bg-white" /></span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fenêtre de discussion */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog" aria-label={cfg.name || "Assistant ERAICO"} data-lenis-prevent
            initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="fixed inset-0 z-[95] flex origin-bottom-right flex-col overflow-hidden bg-page sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(640px,calc(100dvh-2.5rem))] sm:w-[400px] sm:rounded-[1.75rem] sm:border sm:border-line sm:shadow-[0_30px_80px_rgba(7,27,59,0.28)]"
          >
            {/* En-tête */}
            <header className="relative flex items-center gap-3 overflow-hidden bg-navy px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white">
              <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-electric/60 blur-3xl" aria-hidden="true" />
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logos/eraico-emblem-white.svg" alt="" className="h-6 w-6 object-contain" />
              </span>
              <div className="relative min-w-0 flex-1">
                <p className="truncate font-semibold">{cfg.name || "Assistant ERAICO"}</p>
                <p className="flex items-center gap-1.5 truncate whitespace-nowrap text-xs text-white/70"><span className="h-2 w-2 rounded-full bg-[#25D366]" aria-hidden="true" /> {ui.status}</p>
              </div>
              {msgs.length > 0 && <button type="button" onClick={reset} title={ui.reset} aria-label={ui.reset} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><RotateCcw size={17} /></button>}
              <button type="button" onClick={() => toggle(false)} aria-label={ui.close} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"><X size={20} /></button>
            </header>

            {/* Messages */}
            <div ref={list} className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-surface/50 px-4 py-5" aria-live="polite">
              <Bubble role="bot" text={welcome} />
              {msgs.map((m, i) => (
                <div key={i} className="space-y-2">
                  <Bubble role={m.role} text={m.text} />
                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-col items-start gap-2 pl-1">
                      {m.actions.map((a, k) => <ActionButton key={k} a={a} wa={waHref} onQuote={() => { logEvent("quote"); setOpen(false); openQuote(); }} onLog={(t) => { logEvent(t); if (t === "link") setOpen(false); }} />)}
                    </div>
                  )}
                </div>
              ))}
              {busy && (
                <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-card px-4 py-3 shadow-sm" role="status" aria-label={ui.typing}>
                  {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-electric/70" style={{ animationDelay: `${d * 0.15}s` }} />)}
                </div>
              )}
            </div>

            {/* Suggestions + saisie */}
            <div className="border-t border-line bg-page px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
              {chips.length > 0 && !busy && (
                <div className="-mx-1 mb-2.5 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
                  {chips.map((c) => (
                    <button key={c.id} type="button" onClick={() => ask(c.label)} className="shrink-0 rounded-full border border-line bg-card px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-electric hover:text-accent">{c.label}</button>
                  ))}
                </div>
              )}
              <form onSubmit={onSubmit} className="flex items-center gap-2">
                <label htmlFor="chat-input" className="sr-only">{ui.placeholder}</label>
                <input id="chat-input" ref={field} value={input} onChange={(e) => setInput(e.target.value)} maxLength={600} autoComplete="off" placeholder={ui.placeholder}
                  className="min-h-[46px] flex-1 rounded-full border border-line bg-surface px-4 text-[15px] text-ink outline-none transition focus:border-electric focus:bg-page" />
                <button type="submit" disabled={!input.trim() || busy} aria-label={ui.send} className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-electric text-white transition-opacity disabled:opacity-40"><Send size={18} /></button>
              </form>
              <a href={waHref()} target="_blank" rel="noopener noreferrer" onClick={() => logEvent("whatsapp")} className="mt-2.5 flex min-h-[40px] items-center justify-center gap-2 rounded-full text-xs font-semibold text-[#128C7E] transition-colors hover:bg-[#25D366]/10 dark:text-[#25D366]">
                <WhatsAppIcon size={16} /> {ui.team}
              </a>
              <p className="text-center text-[10px] text-muted">{ui.privacy}</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

function Bubble({ role, text }: { role: "user" | "bot"; text: string }) {
  const bot = role === "bot";
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className={`flex ${bot ? "justify-start" : "justify-end"}`}>
      <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-[14.5px] leading-relaxed ${bot ? "rounded-bl-md bg-card text-ink shadow-sm" : "rounded-br-md bg-electric text-white"}`}>{text}</p>
    </motion.div>
  );
}

function ActionButton({ a, wa, onQuote, onLog }: { a: Action; wa: () => string; onQuote: () => void; onLog: (t: string) => void }) {
  const base = "inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold transition-transform hover:-translate-y-0.5";
  if (a.type === "whatsapp") return <a href={wa()} target="_blank" rel="noopener noreferrer" onClick={() => onLog("whatsapp")} className={`${base} bg-[#25D366] text-white shadow-[0_8px_20px_rgba(37,211,102,0.35)]`}><WhatsAppIcon size={18} /> {a.label}</a>;
  if (a.type === "call") return <a href={`tel:${FALLBACK_PHONE}`} onClick={() => onLog("call")} className={`${base} border border-line bg-card text-ink`}><Phone size={16} aria-hidden="true" /> {a.label}</a>;
  if (a.type === "quote") return <button type="button" onClick={onQuote} className={`${base} bg-electric text-white`}><FileText size={16} aria-hidden="true" /> {a.label} <ArrowRight size={15} aria-hidden="true" /></button>;
  return <a href={a.url} onClick={() => onLog("link")} className={`${base} border border-line bg-card text-ink`}>{a.label} <ExternalLink size={14} aria-hidden="true" /></a>;
}
