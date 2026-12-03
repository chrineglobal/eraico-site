"use client";

import { useCallback, useEffect, useState } from "react";
import { Bot, MessageSquare, Phone, Plus, Save, Trash2, X } from "lucide-react";
import { api, can } from "../api";
import { Badge, Btn, Card, Empty, Input, Kpi, Toggle } from "../ui";
import { useAdmin } from "../AdminApp";

/* eslint-disable @typescript-eslint/no-explicit-any */
type L10n = { fr: string; en: string };
interface Session { sid: string; started: string; last: string; msgs: number; wa: number; calls: number; quotes: number; lang: string; first_msg: string }
interface Line { ts: string; role: "user" | "bot" | "event"; text: string; engine: string; path: string }
interface Faq { keywords: string; fr: string; en: string }

export function ChatbotPanel() {
  const { user } = useAdmin();
  const [tab, setTab] = useState<"conv" | "settings" | "brain">("conv");
  const tabs = [["conv", "Conversations"], ["settings", "Réglages & WhatsApp"], ...(can(user, "admin") ? [["brain", "Réponses & IA"]] : [])] as [typeof tab, string][];
  return (
    <div className="space-y-6">
      <div className="flex w-fit flex-wrap gap-1 rounded-full bg-surface p-1">
        {tabs.map(([k, l]) => <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"}`}>{l}</button>)}
      </div>
      {tab === "conv" && <Conversations />}
      {tab === "settings" && <Settings />}
      {tab === "brain" && <Brain />}
    </div>
  );
}

/* ---------- Conversations ---------- */
function Conversations() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<{ items: Session[]; totals: Record<string, number> } | null>(null);
  const [open, setOpen] = useState<Session | null>(null);
  const [lines, setLines] = useState<Line[] | null>(null);
  useEffect(() => { api<{ items: Session[]; totals: Record<string, number> }>(`chat.php?action=sessions&days=${days}`).then(setData); }, [days]);
  useEffect(() => { if (!open) return; setLines(null); api<{ items: Line[] }>(`chat.php?action=transcript&sid=${open.sid}`).then((r) => setLines(r.items)); }, [open]);
  if (!data) return <p className="text-muted">Chargement…</p>;
  const t = data.totals;
  const rate = t.sessions ? Math.round(((t.whatsapp + t.calls + t.quotes) / t.sessions) * 100) : 0;
  const fmt = (s: string) => new Date(s).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <div className="flex justify-end gap-1">
        {[7, 30, 90].map((d) => <button key={d} type="button" onClick={() => setDays(d)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${days === d ? "bg-electric text-white" : "text-muted hover:bg-surface"}`}>{d} jours</button>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Conversations" value={t.sessions} />
        <Kpi label="Messages des visiteurs" value={t.messages} />
        <Kpi label="Passages sur WhatsApp" value={t.whatsapp} />
        <Kpi label="Mise en relation (WhatsApp, appel, devis)" value={rate} suffix=" %" />
      </div>
      <Card title="Dernières conversations">
        {data.items.length === 0 ? <Empty>Aucune conversation sur la période.</Empty> : (
          <ul className="divide-y divide-line">
            {data.items.map((s) => (
              <li key={s.sid}>
                <button type="button" onClick={() => setOpen(s)} className="flex w-full flex-wrap items-center gap-3 py-3 text-left hover:bg-surface/60 sm:flex-nowrap">
                  <MessageSquare size={18} className="shrink-0 text-accent" aria-hidden="true" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink">« {s.first_msg} »</span><span className="text-xs text-muted">{fmt(s.last)} · {s.msgs} message{s.msgs > 1 ? "s" : ""} · {String(s.lang).toUpperCase()}</span></span>
                  <span className="flex gap-1.5">
                    {s.wa > 0 && <Badge tone="green">WhatsApp</Badge>}
                    {s.calls > 0 && <Badge tone="blue">Appel</Badge>}
                    {s.quotes > 0 && <Badge tone="amber">Devis</Badge>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {open && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div className="absolute inset-0 bg-navy/40" onClick={() => setOpen(null)} aria-hidden="true" />
          <aside role="dialog" aria-modal="true" aria-label="Conversation" className="relative flex h-full w-full max-w-md flex-col bg-page shadow-2xl">
            <header className="flex items-center justify-between border-b border-line p-5">
              <div><p className="font-semibold text-ink">Conversation</p><p className="text-xs text-muted">{fmt(open.started)}</p></div>
              <button type="button" onClick={() => setOpen(null)} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface" aria-label="Fermer"><X size={18} /></button>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto bg-surface/50 p-5">
              {!lines ? <p className="text-muted">Chargement…</p> : lines.map((l, i) => l.role === "event" ? (
                <p key={i} className="text-center text-xs font-semibold text-accent">→ {l.text === "whatsapp" ? "A ouvert WhatsApp" : l.text === "call" ? "A lancé un appel" : l.text === "quote" ? "A ouvert le formulaire de devis" : "A suivi un lien"} · {new Date(l.ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
              ) : (
                <div key={i} className={`flex ${l.role === "bot" ? "justify-start" : "justify-end"}`}>
                  <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm ${l.role === "bot" ? "bg-card text-ink" : "bg-electric text-white"}`}>{l.text}{l.role === "bot" && l.engine === "ai" && <span className="mt-1 block text-[10px] text-muted">IA</span>}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

/* ---------- Réglages publics ---------- */
function Settings() {
  const { settings, save, user } = useAdmin();
  const editable = can(user, "editor");
  const pick = () => structuredClone({ chatbot: settings!.public.chatbot, whatsapp: settings!.public.whatsapp }) as { chatbot: { enabled: boolean; name: string; teaserDelay: number; welcome: L10n; teaser: L10n }; whatsapp: { enabled: boolean; number: string; message: L10n } };
  const [d, setD] = useState(pick);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { setD(pick()); }, [settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(d) !== JSON.stringify(pick());
  const c = d.chatbot, w = d.whatsapp;
  const setC = (p: Partial<typeof c>) => setD({ ...d, chatbot: { ...c, ...p } });
  const setW = (p: Partial<typeof w>) => setD({ ...d, whatsapp: { ...w, ...p } });
  const publish = async () => { setBusy(true); setMsg(""); try { await save({ public: d }); setMsg("Publié."); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); } };
  return (
    <>
      <Card title="Assistant du site">
        <div className="space-y-4">
          <Toggle label="Afficher l'assistant sur le site" hint="Bulle en bas à droite de toutes les pages. Désactivé, un simple bouton WhatsApp le remplace." checked={c.enabled} disabled={!editable} onChange={(v) => setC({ enabled: v })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Nom affiché" value={c.name} disabled={!editable} onChange={(v) => setC({ name: v })} />
            <Input label="Bulle d'invitation après (secondes)" type="number" value={String(c.teaserDelay)} disabled={!editable} onChange={(v) => setC({ teaserDelay: Math.max(4, Number(v) || 12) })} />
            <Input label="Message d'accueil (FR)" textarea value={c.welcome.fr} disabled={!editable} onChange={(v) => setC({ welcome: { ...c.welcome, fr: v } })} />
            <Input label="Message d'accueil (EN)" textarea value={c.welcome.en} disabled={!editable} onChange={(v) => setC({ welcome: { ...c.welcome, en: v } })} />
            <Input label="Bulle d'invitation (FR)" value={c.teaser.fr} disabled={!editable} onChange={(v) => setC({ teaser: { ...c.teaser, fr: v } })} />
            <Input label="Bulle d'invitation (EN)" value={c.teaser.en} disabled={!editable} onChange={(v) => setC({ teaser: { ...c.teaser, en: v } })} />
          </div>
        </div>
      </Card>
      <Card title="Mise en relation WhatsApp">
        <div className="space-y-4">
          <Input label="Numéro WhatsApp et appels (format international)" value={w.number} disabled={!editable} onChange={(v) => setW({ number: v })} hint="Le visiteur est redirigé vers ce numéro avec sa question déjà rédigée." />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Message par défaut (FR)" textarea value={w.message.fr} disabled={!editable} onChange={(v) => setW({ message: { ...w.message, fr: v } })} />
            <Input label="Message par défaut (EN)" textarea value={w.message.en} disabled={!editable} onChange={(v) => setW({ message: { ...w.message, en: v } })} />
          </div>
          {w.number.replace(/\D/g, "").length >= 8 && <a href={`https://wa.me/${w.number.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"><Phone size={15} /> Tester le lien WhatsApp</a>}
        </div>
      </Card>
      <div className="flex items-center justify-end gap-3">
        {msg && <p className="text-sm text-muted">{msg}</p>}
        <Btn busy={busy} disabled={!dirty || !editable} onClick={publish}><Save size={16} /> Publier</Btn>
      </div>
    </>
  );
}

/* ---------- Réponses personnalisées & IA (admin) ---------- */
function Brain() {
  const [cfg, setCfg] = useState<any>(null);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api<any>("chat.php?action=config.get").then((r) => { setCfg(r); setKey(""); }), []);
  useEffect(() => { load(); }, [load]);
  if (!cfg) return <p className="text-muted">Chargement…</p>;
  const faq: Faq[] = cfg.faq;
  const setFaq = (f: Faq[]) => setCfg({ ...cfg, faq: f });
  const save = async (removeKey = false) => {
    setBusy(true); setMsg("");
    try {
      const ai: any = { enabled: cfg.ai.enabled, model: cfg.ai.model };
      if (key.trim() || removeKey) ai.key = removeKey ? "" : key.trim();
      await api("chat.php?action=config.save", { ai, extra: cfg.extra, faq });
      setMsg("Enregistré."); load();
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <>
      <Card title="Réponses personnalisées">
        <p className="mb-4 text-sm text-muted">Ajoutez vos propres questions fréquentes : dès qu'un visiteur utilise l'un des mots-clés, l'assistant donne votre réponse (et propose WhatsApp). Elles sont prioritaires sur les réponses intégrées.</p>
        {faq.length === 0 && <Empty>Aucune réponse personnalisée.</Empty>}
        <div className="space-y-4">
          {faq.map((f, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-line p-4">
              <div className="flex items-start gap-2">
                <div className="flex-1"><Input label="Mots-clés déclencheurs (séparés par des virgules)" placeholder="garantie, panneaux, durée de vie" value={f.keywords} onChange={(v) => setFaq(faq.map((x, k) => (k === i ? { ...x, keywords: v } : x)))} /></div>
                <button type="button" onClick={() => setFaq(faq.filter((_, k) => k !== i))} className="mt-6 inline-flex h-10 w-10 items-center justify-center rounded-full text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40" aria-label="Supprimer cette réponse"><Trash2 size={16} /></button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Réponse (FR)" textarea value={f.fr} onChange={(v) => setFaq(faq.map((x, k) => (k === i ? { ...x, fr: v } : x)))} />
                <Input label="Réponse (EN, facultatif)" textarea value={f.en} onChange={(v) => setFaq(faq.map((x, k) => (k === i ? { ...x, en: v } : x)))} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4"><Btn variant="outline" small onClick={() => setFaq([...faq, { keywords: "", fr: "", en: "" }])}><Plus size={14} /> Ajouter une réponse</Btn></div>
      </Card>

      <Card title={<span className="flex items-center gap-2"><Bot size={18} /> Mode IA (facultatif)</span>}>
        <p className="mb-4 text-sm text-muted">
          Sans clé, l'assistant utilise son moteur intégré (gratuit) : il reconnaît les questions sur vos services, délais, tarifs, réalisations, horaires… Avec une clé API Anthropic (Claude), il comprend les questions libres et formule des réponses naturelles, toujours limitées aux informations d'ERAICO. La clé reste sur le serveur et n'est jamais visible des visiteurs ; la facturation se fait à l'usage sur votre compte Anthropic.
        </p>
        <div className="space-y-4">
          <Toggle label="Activer le mode IA" checked={!!cfg.ai.enabled} onChange={(v) => setCfg({ ...cfg, ai: { ...cfg.ai, enabled: v } })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={cfg.ai.hasKey ? `Clé API enregistrée (${cfg.ai.keyHint}) — saisir pour remplacer` : "Clé API Anthropic"} type="password" placeholder="sk-ant-…" value={key} onChange={setKey} hint="À créer sur console.anthropic.com › API Keys." />
            <Input label="Modèle" value={cfg.ai.model} onChange={(v) => setCfg({ ...cfg, ai: { ...cfg.ai, model: v } })} hint="claude-haiku-5-5 : rapide et économique." />
          </div>
          {cfg.ai.hasKey && <button type="button" onClick={() => save(true)} className="text-xs font-semibold text-red-600 hover:underline">Supprimer la clé enregistrée</button>}
          <Input label="Informations complémentaires pour l'IA (offres du moment, zones d'intervention, garanties…)" textarea value={cfg.extra} onChange={(v) => setCfg({ ...cfg, extra: v })} />
          {!cfg.curl && <p className="text-sm text-red-600">L'extension cURL de PHP est indisponible sur l'hébergement : le mode IA ne peut pas fonctionner.</p>}
          {cfg.ai.enabled && !cfg.ai.hasKey && !key && <p className="text-sm text-amber-600">Ajoutez une clé API pour que le mode IA s'active ; en attendant, le moteur intégré répond.</p>}
          {cfg.lastError && <p className="text-sm text-red-600">Dernière erreur de l'IA ({new Date(cfg.lastError.ts).toLocaleString("fr-FR")}, code {cfg.lastError.code}) : le moteur intégré a pris le relais. Vérifiez la clé, le modèle et le crédit du compte.</p>}
        </div>
      </Card>
      <div className="flex items-center justify-end gap-3">
        {msg && <p className="text-sm text-muted">{msg}</p>}
        <Btn busy={busy} onClick={() => save()}><Save size={16} /> Enregistrer</Btn>
      </div>
    </>
  );
}
