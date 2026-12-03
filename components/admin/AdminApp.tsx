"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import {
  Activity, BarChart3, Bot, BriefcaseBusiness, Newspaper, ExternalLink, FileText, Inbox, LayoutDashboard, Layers, LogOut, Megaphone, Menu, Search, Settings2, Sparkles, UserCog, Users, X,
  type LucideIcon,
} from "lucide-react";
import { api, can, ROLE_LABEL, setCsrf, type User } from "./api";
import { Btn, Input } from "./ui";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Overview, Analytics } from "./panels/Stats";
import { Leads } from "./panels/Leads";
import { ContentEditor } from "./panels/ContentEditor";
import { SectionsPanel, AppearancePanel, FormPanel, ElementsPanel, SeoPanel } from "./panels/Settings";
import { UsersPanel, ActivityPanel, AccountPanel } from "./panels/Team";
import { BlogPanel } from "./panels/Blog";
import { WorksPanel } from "./panels/Works";
import { ChatbotPanel } from "./panels/Chatbot";

/* ---------- Réglages partagés entre les panneaux ---------- */
type AnySettings = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
interface SettingsCtx { settings: AnySettings | null; save: (patch: AnySettings) => Promise<void>; user: User | null }
const SettingsContext = createContext<SettingsCtx>({ settings: null, save: async () => {}, user: null });
export const useAdmin = () => useContext(SettingsContext);

type PanelKey = "overview" | "analytics" | "leads" | "chatbot" | "blog" | "works" | "content" | "sections" | "appearance" | "form" | "elements" | "seo" | "users" | "activity" | "account";
const NAV: { group: string; items: { key: PanelKey; label: string; Icon: LucideIcon; role?: "admin" | "editor" }[] }[] = [
  { group: "Suivi", items: [
    { key: "overview", label: "Vue d'ensemble", Icon: LayoutDashboard },
    { key: "analytics", label: "Statistiques", Icon: BarChart3 },
    { key: "leads", label: "Demandes de devis", Icon: Inbox },
    { key: "chatbot", label: "Assistant & WhatsApp", Icon: Bot },
  ] },
  { group: "Site web", items: [
    { key: "blog", label: "Blog", Icon: Newspaper },
    { key: "works", label: "Réalisations", Icon: BriefcaseBusiness },
    { key: "content", label: "Textes & images", Icon: FileText },
    { key: "sections", label: "Sections", Icon: Layers },
    { key: "elements", label: "Bannière, WhatsApp, popup", Icon: Megaphone },
    { key: "appearance", label: "Animations & thème", Icon: Sparkles },
    { key: "form", label: "Formulaire & e-mails", Icon: Settings2 },
    { key: "seo", label: "SEO & intégrations", Icon: Search },
  ] },
  { group: "Équipe", items: [
    { key: "users", label: "Utilisateurs", Icon: Users, role: "admin" },
    { key: "activity", label: "Journal d'activité", Icon: Activity, role: "admin" },
    { key: "account", label: "Mon compte", Icon: UserCog },
  ] },
];

/* ---------- Écrans d'accès ---------- */
function AuthScreen({ mode, onDone }: { mode: "login" | "setup"; onDone: () => void }) {
  const [f, setF] = useState({ key: "", name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const r = await api<{ csrf?: string }>(`auth.php?action=${mode}`, f);
      if (r.csrf) setCsrf(r.csrf);
      onDone();
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-navy px-5 py-10">
      <div className="grid-lines-dark absolute inset-0" aria-hidden="true" />
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-electric/40 blur-[100px]" aria-hidden="true" />
      <form onSubmit={submit} className="relative w-full max-w-md rounded-[1.75rem] bg-card p-8 shadow-2xl">
        <Image src="/logos/eraico-horizontal.svg" alt="ERAICO" width={170} height={25} className="h-auto w-[170px] dark:hidden" />
        <Image src="/logos/eraico-horizontal-white.svg" alt="ERAICO" width={170} height={25} className="hidden h-auto w-[170px] dark:block" />
        <h1 className="mt-7 text-2xl font-semibold text-ink">{mode === "setup" ? "Créer le compte administrateur" : "Tableau de bord"}</h1>
        <p className="mt-2 text-sm text-muted">{mode === "setup" ? "Première connexion : saisissez la clé d'installation reçue, puis vos identifiants." : "Connectez-vous pour gérer le site ERAICO."}</p>
        <div className="mt-6 space-y-4">
          {mode === "setup" && <Input label="Clé d'installation" value={f.key} onChange={(v) => setF({ ...f, key: v })} />}
          {mode === "setup" && <Input label="Nom complet" value={f.name} onChange={(v) => setF({ ...f, name: v })} />}
          <Input label="E-mail" type="email" value={f.email} onChange={(v) => setF({ ...f, email: v })} />
          <Input label="Mot de passe" type="password" value={f.password} onChange={(v) => setF({ ...f, password: v })} hint={mode === "setup" ? "10 caractères minimum." : undefined} />
        </div>
        {err && <p className="mt-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300" role="alert">{err}</p>}
        <div className="mt-6"><Btn type="submit" busy={busy}>{mode === "setup" ? "Créer et se connecter" : "Se connecter"}</Btn></div>
      </form>
    </main>
  );
}

/* ---------- Application ---------- */
export function AdminApp() {
  const [state, setState] = useState<"loading" | "login" | "setup" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<AnySettings | null>(null);
  const [panel, setPanel] = useState<PanelKey>("overview");
  const [nav, setNav] = useState(false);
  const [toast, setToast] = useState("");

  const boot = useCallback(async () => {
    try {
      const me = await api<{ user: User | null; csrf: string; needsSetup: boolean }>("auth.php?action=me");
      setCsrf(me.csrf);
      if (me.needsSetup) return setState("setup");
      if (!me.user) return setState("login");
      setUser(me.user);
      const s = await api<{ settings: AnySettings }>("admin.php?action=settings.get");
      setSettings(s.settings);
      setState("ready");
    } catch (e) {
      setError((e as Error).message + " — vérifiez que PHP est actif sur l'hébergement.");
      setState("error");
    }
  }, []);
  useEffect(() => { boot(); }, [boot]);
  useEffect(() => {
    const h = window.location.hash.slice(1) as PanelKey;
    if (h) setPanel(h);
  }, []);
  useEffect(() => { if (state === "ready") history.replaceState(null, "", `#${panel}`); }, [panel, state]);

  const save = useCallback(async (patch: AnySettings) => {
    const r = await api<{ settings: AnySettings }>("admin.php?action=settings.save", { settings: patch });
    setSettings(r.settings);
    setToast("Modifications publiées sur le site");
    window.setTimeout(() => setToast(""), 2600);
  }, []);

  if (state === "loading") return <div className="flex min-h-[100dvh] items-center justify-center bg-page text-muted">Chargement…</div>;
  if (state === "error") return <div className="flex min-h-[100dvh] items-center justify-center bg-page p-6 text-center text-ink">{error}</div>;
  if (state === "login" || state === "setup") return <AuthScreen mode={state} onDone={boot} />;

  const logout = async () => { await api("auth.php?action=logout", {}); setUser(null); setState("login"); };
  const items = NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.role || can(user, i.role)) }));
  const current = items.flatMap((g) => g.items).find((i) => i.key === panel) ?? items[0].items[0];

  const content: Record<PanelKey, ReactNode> = {
    overview: <Overview onOpen={setPanel} />, analytics: <Analytics />, leads: <Leads />, chatbot: <ChatbotPanel />, blog: <BlogPanel />, works: <WorksPanel />, content: <ContentEditor />,
    sections: <SectionsPanel />, appearance: <AppearancePanel />, form: <FormPanel />, elements: <ElementsPanel />, seo: <SeoPanel />,
    users: <UsersPanel />, activity: <ActivityPanel />, account: <AccountPanel />,
  };

  return (
    <SettingsContext.Provider value={{ settings, save, user }}>
      <div className="min-h-[100dvh] bg-page lg:grid lg:grid-cols-[264px_1fr]">
        {/* Barre latérale */}
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-card transition-transform lg:sticky lg:top-0 lg:h-[100dvh] lg:translate-x-0 ${nav ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between px-5 py-5">
            <Image src="/logos/eraico-horizontal.svg" alt="ERAICO" width={150} height={22} className="h-auto w-[150px] dark:hidden" />
            <Image src="/logos/eraico-horizontal-white.svg" alt="ERAICO" width={150} height={22} className="hidden h-auto w-[150px] dark:block" />
            <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface lg:hidden" onClick={() => setNav(false)} aria-label="Fermer le menu"><X size={18} /></button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Administration">
            {items.map((g) => g.items.length > 0 && (
              <div key={g.group} className="mt-4 first:mt-0">
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{g.group}</p>
                {g.items.map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => { setPanel(key); setNav(false); }}
                    aria-current={panel === key ? "page" : undefined}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors ${panel === key ? "bg-electric text-white" : "text-ink hover:bg-surface"}`}
                  >
                    <Icon size={18} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="border-t border-line p-4">
            <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user ? ROLE_LABEL[user.role] : ""} · {user?.email}</p>
            <div className="mt-3 flex items-center gap-1">
              <ThemeToggle />
              <a href="/" target="_blank" rel="noopener" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface" aria-label="Voir le site" title="Voir le site"><ExternalLink size={18} /></a>
              <button type="button" onClick={logout} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface" aria-label="Déconnexion" title="Déconnexion"><LogOut size={18} /></button>
            </div>
          </div>
        </aside>
        {nav && <div className="fixed inset-0 z-40 bg-navy/50 lg:hidden" onClick={() => setNav(false)} aria-hidden="true" />}

        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-page/90 px-5 py-4 backdrop-blur sm:px-8">
            <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface lg:hidden" onClick={() => setNav(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button>
            <h1 className="text-lg font-semibold text-ink sm:text-xl">{current.label}</h1>
          </header>
          <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-8">{content[current.key]}</main>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white shadow-xl">{toast}</div>}
    </SettingsContext.Provider>
  );
}
