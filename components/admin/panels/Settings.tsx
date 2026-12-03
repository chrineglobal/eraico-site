"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import { can } from "../api";
import { Btn, Card, Input, Select, Toggle } from "../ui";
import { useAdmin } from "../AdminApp";

/* eslint-disable @typescript-eslint/no-explicit-any */
type L10n = { fr: string; en: string };

/** Brouillon local d'une partie des réglages, publié d'un clic. */
function useDraft<T>(pick: (s: any) => T) {
  const { settings, save, user } = useAdmin();
  const [draft, setDraft] = useState<T>(() => structuredClone(pick(settings)));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setDraft(structuredClone(pick(settings))); }, [settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(draft) !== JSON.stringify(pick(settings));
  const publish = async (patch: any) => {
    setBusy(true); setErr("");
    try { await save(patch); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return { draft, setDraft, dirty, publish, busy, err, editable: can(user, "editor"), admin: can(user, "admin") };
}

function SaveBar({ dirty, busy, err, onSave, disabled }: { dirty: boolean; busy: boolean; err: string; onSave: () => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
      {dirty && !err && <p className="text-sm text-muted">Modifications non publiées</p>}
      <Btn onClick={onSave} busy={busy} disabled={!dirty || disabled}><Save size={16} /> Publier</Btn>
    </div>
  );
}

function Bilingual({ label, value, onChange, textarea, disabled }: { label: string; value: L10n; onChange: (v: L10n) => void; textarea?: boolean; disabled?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Input label={`${label} (FR)`} value={value.fr} onChange={(v) => onChange({ ...value, fr: v })} textarea={textarea} disabled={disabled} />
      <Input label={`${label} (EN)`} value={value.en} onChange={(v) => onChange({ ...value, en: v })} textarea={textarea} disabled={disabled} />
    </div>
  );
}

function Stack({ children }: { children: ReactNode }) { return <div className="space-y-6">{children}</div>; }

/* ---------- Sections ---------- */
const SECTION_LABEL: Record<string, string> = {
  hero: "Accueil (haut de page)", impact: "L'Afrique en mouvement (photos)", founder_guia: "Le mot du PDG — Guia Emmanuel", pillars: "Trois pôles (énergie, robotique, IA)",
  founder_christian: "La vision du CTO — Christian Nanga", services: "Services numériques & IA", work: "Nos réalisations", founder_princewill: "Le mot du CEO — Che Princewill",
  audience: "Solutions par profil", trust: "Méthode & chiffres clés", team: "Notre équipe", cta: "Bandeau « Votre prochain projet »", contact: "Contact & devis",
};

export function SectionsPanel() {
  const { draft, setDraft, dirty, publish, busy, err, editable } = useDraft((s) => s.public.sections as { order: string[]; hidden: string[] });
  const move = (i: number, d: -1 | 1) => {
    const o = [...draft.order]; const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]]; setDraft({ ...draft, order: o });
  };
  const toggle = (k: string) => setDraft({ ...draft, hidden: draft.hidden.includes(k) ? draft.hidden.filter((x) => x !== k) : [...draft.hidden, k] });
  return (
    <Stack>
      <Card title="Ordre et visibilité des sections">
        <p className="mb-4 text-sm text-muted">Réorganisez la page d'accueil avec les flèches, masquez une section avec l'œil. Le menu et le pied de page restent toujours visibles.</p>
        <ol className="space-y-2">
          {draft.order.map((k, i) => {
            const hidden = draft.hidden.includes(k);
            return (
              <li key={k} className={`flex items-center gap-3 rounded-xl border border-line p-3 ${hidden ? "bg-surface/60 opacity-60" : "bg-page"}`}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-bold text-ink">{i + 1}</span>
                <span className={`flex-1 text-sm font-medium text-ink ${hidden ? "line-through" : ""}`}>{SECTION_LABEL[k] ?? k}</span>
                <button type="button" disabled={!editable || i === 0} onClick={() => move(i, -1)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30" aria-label="Monter"><ArrowUp size={16} /></button>
                <button type="button" disabled={!editable || i === draft.order.length - 1} onClick={() => move(i, 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30" aria-label="Descendre"><ArrowDown size={16} /></button>
                <button type="button" disabled={!editable} onClick={() => toggle(k)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface" aria-label={hidden ? "Afficher" : "Masquer"} title={hidden ? "Afficher" : "Masquer"}>{hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </li>
            );
          })}
        </ol>
      </Card>
      <SaveBar dirty={dirty} busy={busy} err={err} disabled={!editable} onSave={() => publish({ public: { sections: draft } })} />
    </Stack>
  );
}

/* ---------- Animations & thème ---------- */
export function AppearancePanel() {
  const { draft, setDraft, dirty, publish, busy, err, editable } = useDraft((s) => ({ animations: s.public.animations, theme: s.public.theme }));
  return (
    <Stack>
      <Card title="Animations">
        <div className="space-y-3">
          <Toggle label="Animation de l'emblème au chargement" hint="L'emblème se dessine à la première visite de chaque session." checked={draft.animations.intro} disabled={!editable} onChange={(v) => setDraft({ ...draft, animations: { ...draft.animations, intro: v } })} />
          <Toggle label="Défilement fluide" hint="Défilement amorti et barre de progression de lecture." checked={draft.animations.smooth} disabled={!editable} onChange={(v) => setDraft({ ...draft, animations: { ...draft.animations, smooth: v } })} />
          <Toggle label="Animations d'apparition" hint="Révélation des sections, des cartes et des portraits au défilement. Désactivez pour un site plus sobre." checked={draft.animations.reveal} disabled={!editable} onChange={(v) => setDraft({ ...draft, animations: { ...draft.animations, reveal: v } })} />
        </div>
        <p className="mt-4 text-xs text-muted">Les visiteurs qui ont demandé à réduire les animations sur leur appareil ne les voient jamais, quel que soit ce réglage.</p>
      </Card>
      <Card title="Thème par défaut">
        <div className="max-w-sm">
          <Select label="Affichage à la première visite" value={draft.theme} onChange={(v) => setDraft({ ...draft, theme: v })} options={[{ value: "system", label: "Selon l'appareil du visiteur" }, { value: "light", label: "Clair" }, { value: "dark", label: "Sombre" }]} />
        </div>
        <p className="mt-3 text-xs text-muted">Le visiteur peut toujours changer de mode ; son choix est mémorisé.</p>
      </Card>
      <SaveBar dirty={dirty} busy={busy} err={err} disabled={!editable} onSave={() => publish({ public: draft })} />
    </Stack>
  );
}

/* ---------- Formulaire & e-mails ---------- */
export function FormPanel() {
  const { draft, setDraft, dirty, publish, busy, err, editable, admin } = useDraft((s) => ({ notify: s.notify_emails as string[], form: s.public.form }));
  const [add, setAdd] = useState("");
  return (
    <Stack>
      <Card title="Destinataires des demandes de devis">
        <p className="mb-4 text-sm text-muted">Chaque demande est enregistrée dans « Demandes de devis » et envoyée par e-mail à ces adresses.{!admin && " Seuls les administrateurs peuvent modifier cette liste."}</p>
        <ul className="space-y-2">
          {draft.notify.map((e) => (
            <li key={e} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-page px-4 py-2.5 text-sm text-ink">
              {e}
              {admin && <button type="button" onClick={() => setDraft({ ...draft, notify: draft.notify.filter((x) => x !== e) })} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface" aria-label={`Retirer ${e}`}><Trash2 size={15} /></button>}
            </li>
          ))}
        </ul>
        {admin && (
          <div className="mt-3 flex gap-2">
            <input type="email" value={add} onChange={(e) => setAdd(e.target.value)} placeholder="nouvelle.adresse@exemple.com" aria-label="Ajouter une adresse" className="min-h-[42px] flex-1 rounded-xl border border-line bg-page px-3.5 text-sm text-ink outline-none focus:border-electric" />
            <Btn variant="outline" onClick={() => { if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(add) && !draft.notify.includes(add)) { setDraft({ ...draft, notify: [...draft.notify, add.toLowerCase()] }); setAdd(""); } }}><Plus size={16} /> Ajouter</Btn>
          </div>
        )}
      </Card>
      <Card title="Comportement du formulaire">
        <div className="space-y-3">
          <Toggle label="Étape « Organisation »" hint="Nom de l'entreprise, secteur, taille, ville." checked={draft.form.steps.org} disabled={!editable} onChange={(v) => setDraft({ ...draft, form: { ...draft.form, steps: { ...draft.form.steps, org: v } } })} />
          <Toggle label="Étape « Budget & délais »" hint="Budget envisagé, délai, rôle dans la décision, source." checked={draft.form.steps.budget} disabled={!editable} onChange={(v) => setDraft({ ...draft, form: { ...draft.form, steps: { ...draft.form.steps, budget: v } } })} />
          <Toggle label="Téléphone obligatoire" checked={draft.form.requirePhone} disabled={!editable} onChange={(v) => setDraft({ ...draft, form: { ...draft.form, requirePhone: v } })} />
        </div>
        <div className="mt-5 max-w-md">
          <Input label="Adresse de secours (si l'envoi échoue, la messagerie du visiteur s'ouvre vers cette adresse)" value={draft.form.contactEmail} disabled={!editable} onChange={(v) => setDraft({ ...draft, form: { ...draft.form, contactEmail: v } })} />
        </div>
        <p className="mt-4 text-sm text-muted">Les intitulés des questions et les choix proposés (budgets, secteurs, modules…) se modifient dans « Textes & images » › « Formulaire de devis ».</p>
      </Card>
      <SaveBar dirty={dirty} busy={busy} err={err} disabled={!editable} onSave={() => publish({ ...(admin ? { notify_emails: draft.notify } : {}), public: { form: draft.form } })} />
    </Stack>
  );
}

/* ---------- Éléments : bannière, WhatsApp, popup ---------- */
export function ElementsPanel() {
  const { draft, setDraft, dirty, publish, busy, err, editable } = useDraft((s) => ({ banner: s.public.banner, whatsapp: s.public.whatsapp, popup: s.public.popup }));
  const b = draft.banner, w = draft.whatsapp, p = draft.popup;
  return (
    <Stack>
      <Card title="Bannière d'annonce (haut de page)">
        <div className="space-y-4">
          <Toggle label="Afficher la bannière" checked={b.enabled} disabled={!editable} onChange={(v) => setDraft({ ...draft, banner: { ...b, enabled: v } })} />
          <Bilingual label="Message" value={b.text} disabled={!editable} onChange={(v) => setDraft({ ...draft, banner: { ...b, text: v } })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Lien (facultatif)" value={b.link} placeholder="#services ou https://…" disabled={!editable} onChange={(v) => setDraft({ ...draft, banner: { ...b, link: v } })} />
            <Select label="Couleur" value={b.style} onChange={(v) => setDraft({ ...draft, banner: { ...b, style: v } })} options={[{ value: "electric", label: "Bleu électrique" }, { value: "navy", label: "Bleu nuit" }, { value: "cyan", label: "Bleu clair" }]} />
          </div>
          <Bilingual label="Texte du lien" value={b.linkLabel} disabled={!editable} onChange={(v) => setDraft({ ...draft, banner: { ...b, linkLabel: v } })} />
        </div>
      </Card>
      <Card title="Bouton WhatsApp flottant">
        <div className="space-y-4">
          <Toggle label="Afficher le bouton WhatsApp" hint="En bas à droite de toutes les pages." checked={w.enabled} disabled={!editable} onChange={(v) => setDraft({ ...draft, whatsapp: { ...w, enabled: v } })} />
          <Input label="Numéro WhatsApp (format international)" placeholder="+237 6XX XX XX XX" value={w.number} disabled={!editable} onChange={(v) => setDraft({ ...draft, whatsapp: { ...w, number: v } })} />
          <Bilingual label="Message pré-rempli" value={w.message} disabled={!editable} onChange={(v) => setDraft({ ...draft, whatsapp: { ...w, message: v } })} />
        </div>
      </Card>
      <Card title="Fenêtre promotionnelle (popup)">
        <div className="space-y-4">
          <Toggle label="Afficher la fenêtre" hint="Une seule fois par visite, après le délai choisi. Le bouton ouvre le formulaire de devis." checked={p.enabled} disabled={!editable} onChange={(v) => setDraft({ ...draft, popup: { ...p, enabled: v } })} />
          <div className="max-w-[200px]"><Input label="Délai d'apparition (secondes)" type="number" value={String(p.delay)} disabled={!editable} onChange={(v) => setDraft({ ...draft, popup: { ...p, delay: Math.max(3, Number(v) || 20) } })} /></div>
          <Bilingual label="Titre" value={p.title} disabled={!editable} onChange={(v) => setDraft({ ...draft, popup: { ...p, title: v } })} />
          <Bilingual label="Texte" value={p.text} textarea disabled={!editable} onChange={(v) => setDraft({ ...draft, popup: { ...p, text: v } })} />
          <Bilingual label="Bouton" value={p.cta} disabled={!editable} onChange={(v) => setDraft({ ...draft, popup: { ...p, cta: v } })} />
        </div>
      </Card>
      <SaveBar dirty={dirty} busy={busy} err={err} disabled={!editable} onSave={() => publish({ public: draft })} />
    </Stack>
  );
}

/* ---------- SEO & intégrations ---------- */
export function SeoPanel() {
  const { draft, setDraft, dirty, publish, busy, err, editable, admin } = useDraft((s) => ({ seo: s.public.seo, integrations: s.public.integrations }));
  return (
    <Stack>
      <Card title="Référencement (Google)">
        <p className="mb-4 text-sm text-muted">Laissez vide pour garder le titre et la description par défaut.</p>
        <div className="space-y-4">
          <Bilingual label="Titre de la page" value={draft.seo.title} disabled={!editable} onChange={(v) => setDraft({ ...draft, seo: { ...draft.seo, title: v } })} />
          <Bilingual label="Description" value={draft.seo.description} textarea disabled={!editable} onChange={(v) => setDraft({ ...draft, seo: { ...draft.seo, description: v } })} />
        </div>
      </Card>
      <Card title="Intégrations de suivi">
        <p className="mb-4 text-sm text-muted">Les statistiques intégrées fonctionnent toujours. Ajoutez ces identifiants pour envoyer aussi les données vers Google Analytics et Meta (Facebook, Instagram).{!admin && " Réservé aux administrateurs."}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Google Analytics 4 — ID de mesure" placeholder="G-XXXXXXXXXX" value={draft.integrations.ga4} disabled={!admin} onChange={(v) => setDraft({ ...draft, integrations: { ...draft.integrations, ga4: v.trim().toUpperCase() } })} />
          <Input label="Meta Pixel — ID" placeholder="123456789012345" value={draft.integrations.metaPixel} disabled={!admin} onChange={(v) => setDraft({ ...draft, integrations: { ...draft.integrations, metaPixel: v.trim() } })} />
        </div>
      </Card>
      <Card title="Visibilité sur Google et Bing">
        <ol className="mb-5 list-decimal space-y-1.5 pl-5 text-sm text-muted">
          <li>Ouvrez <a className="text-accent underline" href="https://search.google.com/search-console" target="_blank" rel="noopener">Google Search Console</a>, ajoutez le site (« Préfixe d'URL ») et choisissez la vérification par <strong>balise HTML</strong>.</li>
          <li>Copiez uniquement le code entre <code>content=&quot;…&quot;</code> dans le champ ci-dessous, publiez, puis cliquez sur « Valider » dans Search Console.</li>
          <li>Dans « Sitemaps », envoyez : <code className="select-all rounded bg-surface px-1.5 py-0.5 text-ink">{typeof window !== "undefined" ? window.location.origin : ""}/sitemap.xml</code></li>
        </ol>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Code de vérification Google Search Console" placeholder="ex. AbC123xYz…" value={draft.integrations.gscVerify ?? ""} disabled={!admin} onChange={(v) => setDraft({ ...draft, integrations: { ...draft.integrations, gscVerify: v.replace(/.*content="([^"]+)".*/, "$1").trim() } })} />
          <Input label="Code de vérification Bing Webmaster Tools" placeholder="ex. 1A2B3C4D…" value={draft.integrations.bingVerify ?? ""} disabled={!admin} onChange={(v) => setDraft({ ...draft, integrations: { ...draft.integrations, bingVerify: v.replace(/.*content="([^"]+)".*/, "$1").trim() } })} />
        </div>
        <p className="mt-4 text-xs text-muted">Déjà automatique : plan du site, fichier robots.txt, flux RSS, données structurées (Organisation, Article, Fil d&apos;Ariane), balises Open Graph pour les partages, et notification immédiate de Bing à chaque publication (IndexNow).</p>
      </Card>
      <SaveBar dirty={dirty} busy={busy} err={err} disabled={!editable} onSave={() => publish({ public: admin ? draft : { seo: draft.seo } })} />
    </Stack>
  );
}
