"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react";
import { History, ImageUp, RotateCcw, Save, Undo2 } from "lucide-react";
import { translations } from "@/lib/i18n/translations";
import { quoteTranslations } from "@/lib/i18n/quote";
import { api, can } from "../api";
import { Btn, Card, Empty } from "../ui";
import { useAdmin } from "../AdminApp";

type Tree = Record<string, unknown>;
type Path = (string | number)[];
interface Overrides { fr?: Tree; en?: Tree; quote?: { fr?: Tree; en?: Tree } }

const GROUPS: { key: string; label: string; scope: "site" | "quote" }[] = [
  { key: "hero", label: "Accueil (haut de page)", scope: "site" },
  { key: "nav", label: "Menu", scope: "site" },
  { key: "impact", label: "L'Afrique en mouvement", scope: "site" },
  { key: "founders", label: "Mots des fondateurs", scope: "site" },
  { key: "pillars", label: "Trois pôles", scope: "site" },
  { key: "services", label: "Services numériques", scope: "site" },
  { key: "work", label: "Réalisations (titres)", scope: "site" },
  { key: "blog", label: "Blog (titres)", scope: "site" },
  { key: "audience", label: "Solutions par profil", scope: "site" },
  { key: "trust", label: "Méthode & chiffres clés", scope: "site" },
  { key: "team", label: "Équipe", scope: "site" },
  { key: "cta", label: "Bandeau d'appel", scope: "site" },
  { key: "contact", label: "Contact", scope: "site" },
  { key: "footer", label: "Pied de page", scope: "site" },
  { key: "meta", label: "Titre & description par défaut", scope: "site" },
  { key: "*quote", label: "Formulaire de devis (questions)", scope: "quote" },
];

const isImage = (path: Path, v: string) => path[path.length - 1] === "photo" || /^\/(team|uploads|logos)\//.test(v) || /\.(webp|png|jpe?g)$/i.test(v);

function leaves(v: unknown, path: Path = [], out: Path[] = []): Path[] {
  if (typeof v === "string") out.push(path);
  else if (Array.isArray(v)) v.forEach((x, i) => leaves(x, [...path, i], out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) leaves(x, [...path, k], out);
  return out;
}
const getIn = (o: unknown, p: Path): unknown => p.reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Tree)[k as string] : undefined), o);
function setIn(o: Tree, p: Path, v: string | undefined): Tree {
  const [k, ...rest] = p;
  const key = String(k);
  const copy: Tree = { ...(o ?? {}) };
  if (!rest.length) { if (v === undefined) delete copy[key]; else copy[key] = v; }
  else {
    const child = setIn((copy[key] as Tree) ?? {}, rest, v);
    if (Object.keys(child).length) copy[key] = child; else delete copy[key];
  }
  return copy;
}
const label = (p: Path) => p.map((x) => (typeof x === "number" ? `#${x + 1}` : x)).join(" › ");

function MediaField({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const upload = async (f: File) => {
    setBusy(true); setErr("");
    try { const fd = new FormData(); fd.append("file", f); const r = await api<{ url: string }>("admin.php?action=upload", fd); onChange(r.url); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-3">
      <img src={value} alt="" className="h-16 w-16 rounded-xl border border-line bg-surface object-contain" />
      <div className="min-w-0 flex-1">
        <input value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className="w-full rounded-lg border border-line bg-page px-3 py-2 text-xs text-ink outline-none focus:border-electric" aria-label="Adresse de l'image" />
        <div className="mt-1.5 flex items-center gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <Btn small variant="outline" busy={busy} disabled={disabled} onClick={() => input.current?.click()}><ImageUp size={14} /> Remplacer</Btn>
          {err && <span className="text-xs text-red-600">{err}</span>}
        </div>
      </div>
    </div>
  );
}

export function ContentEditor() {
  const { user } = useAdmin();
  const editable = can(user, "editor");
  const [over, setOver] = useState<Overrides>({});
  const [saved, setSaved] = useState<string>("{}");
  const [group, setGroup] = useState(GROUPS[0].key);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [history, setHistory] = useState<{ id: number; note: string; created_at: string; name: string }[] | null>(null);

  const load = () => api<{ content: Overrides }>("admin.php?action=content.get").then((r) => {
    const c = (Array.isArray(r.content) ? {} : r.content) as Overrides;
    setOver(c); setSaved(JSON.stringify(c));
  });
  useEffect(() => { load(); }, []);
  const dirty = JSON.stringify(over) !== saved;

  const g = GROUPS.find((x) => x.key === group)!;
  const base = (loc: "fr" | "en") => (g.scope === "quote" ? quoteTranslations[loc] : translations[loc]) as unknown as Tree;
  const scopeOver = (loc: "fr" | "en"): Tree => (g.scope === "quote" ? over.quote?.[loc] : over[loc]) ?? {};

  const paths = useMemo(() => {
    const root = g.scope === "quote" ? [] : [g.key];
    // Les projets eux-mêmes se gèrent dans « Réalisations ».
    const all = leaves(getIn(base("fr"), root), root).filter((p) => !(p[0] === "work" && p[1] === "items"));
    if (!query) return all;
    const qq = query.toLowerCase();
    return all.filter((p) => label(p).toLowerCase().includes(qq) || ["fr", "en"].some((l) => String(getIn(scopeOver(l as "fr"), p) ?? getIn(base(l as "fr"), p) ?? "").toLowerCase().includes(qq)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, query, over]);

  const value = (loc: "fr" | "en", p: Path) => (getIn(scopeOver(loc), p) as string | undefined) ?? (getIn(base(loc), p) as string) ?? "";
  const changed = (loc: "fr" | "en", p: Path) => getIn(scopeOver(loc), p) !== undefined;
  const set = (loc: "fr" | "en", p: Path, v: string) => {
    const def = getIn(base(loc), p);
    const nextVal = v === def ? undefined : v;
    setOver((o) => {
      if (g.scope === "quote") return { ...o, quote: { ...(o.quote ?? {}), [loc]: setIn(o.quote?.[loc] ?? {}, p, nextVal) } };
      return { ...o, [loc]: setIn(o[loc] ?? {}, p, nextVal) };
    });
  };

  const save = async () => {
    const note = window.prompt("Décrivez brièvement la modification (facultatif) :", "") ?? "";
    setBusy(true); setMsg("");
    try { await api("admin.php?action=content.save", { content: over, note }); setSaved(JSON.stringify(over)); setMsg("Publié : le site affiche les nouveaux textes."); }
    catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };
  const openHistory = () => api<{ items: { id: number; note: string; created_at: string; name: string }[] }>("admin.php?action=content.history").then((r) => setHistory(r.items));
  const restore = async (id: number) => {
    if (!window.confirm(`Restaurer la version #${id} ? La version actuelle restera dans l'historique.`)) return;
    await api("admin.php?action=content.restore", { id }); await load(); setHistory(null); setMsg(`Version #${id} restaurée et publiée.`);
  };

  return (
    <div className="space-y-5">
      <div className="sticky top-[73px] z-20 -mx-1 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-card/95 p-3 backdrop-blur">
        <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Section à modifier" className="min-h-[40px] rounded-full border border-line bg-page px-4 text-sm font-semibold text-ink outline-none focus:border-electric">
          {GROUPS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
        </select>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un texte…" aria-label="Rechercher un texte" className="min-h-[40px] min-w-0 flex-1 rounded-full border border-line bg-page px-4 text-sm text-ink outline-none focus:border-electric" />
        <Btn variant="ghost" small onClick={openHistory}><History size={14} /> Historique</Btn>
        {dirty && <Btn variant="ghost" small onClick={() => setOver(JSON.parse(saved))}><Undo2 size={14} /> Annuler</Btn>}
        <Btn onClick={save} busy={busy} disabled={!dirty || !editable}><Save size={16} /> Publier</Btn>
      </div>
      {msg && <p role="status" className="rounded-xl bg-surface px-4 py-3 text-sm text-ink">{msg}</p>}

      {paths.length === 0 ? <Empty>Aucun texte ne correspond à la recherche.</Empty> : (
        <Card>
          <div className="hidden grid-cols-[minmax(0,180px)_1fr_1fr] gap-4 border-b border-line pb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted md:grid">
            <span>Élément</span><span>Français</span><span>English</span>
          </div>
          <ul className="divide-y divide-line">
            {paths.map((p) => {
              const fr = value("fr", p), en = value("en", p);
              const img = isImage(p, fr);
              const long = Math.max(fr.length, en.length) > 70;
              return (
                <li key={label(p)} className="grid gap-3 py-4 md:grid-cols-[minmax(0,180px)_1fr_1fr] md:gap-4">
                  <p className="break-words text-xs font-medium text-muted">{label(g.scope === "quote" ? p : p.slice(1))}{(changed("fr", p) || changed("en", p)) && <span className="ml-1 font-semibold text-accent">· modifié</span>}</p>
                  {img ? (
                    <div className="md:col-span-2"><MediaField value={fr} disabled={!editable} onChange={(v) => { set("fr", p, v); set("en", p, v); }} /><p className="mt-1 text-xs text-muted">Portraits : PNG ou WebP détouré, 800 × 780 px, tête en haut, pour garder la symétrie.</p></div>
                  ) : (["fr", "en"] as const).map((loc) => (
                    <div key={loc} className="relative">
                      <span className="mb-1 block text-[11px] font-semibold uppercase text-muted md:hidden">{loc === "fr" ? "Français" : "English"}</span>
                      {long ? (
                        <textarea rows={3} value={loc === "fr" ? fr : en} disabled={!editable} onChange={(e) => set(loc, p, e.target.value)} className={`w-full resize-y rounded-xl border bg-page px-3 py-2 text-sm text-ink outline-none focus:border-electric ${changed(loc, p) ? "border-electric/60" : "border-line"}`} />
                      ) : (
                        <input value={loc === "fr" ? fr : en} disabled={!editable} onChange={(e) => set(loc, p, e.target.value)} className={`w-full rounded-xl border bg-page px-3 py-2 text-sm text-ink outline-none focus:border-electric ${changed(loc, p) ? "border-electric/60" : "border-line"}`} />
                      )}
                      {changed(loc, p) && editable && (
                        <button type="button" onClick={() => set(loc, p, String(getIn(base(loc), p) ?? ""))} title="Revenir au texte d'origine" aria-label="Revenir au texte d'origine" className="absolute right-2 top-2 text-muted hover:text-accent md:top-2"><RotateCcw size={14} /></button>
                      )}
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {history && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setHistory(null)} aria-hidden="true" />
          <aside role="dialog" aria-modal="true" aria-label="Historique des versions" className="relative h-full w-full max-w-md overflow-y-auto bg-page p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-ink">Historique des versions</h2>
            <p className="mt-1 text-sm text-muted">Les 50 dernières publications. Restaurer crée une nouvelle version.</p>
            <ul className="mt-5 space-y-2">
              {history.length === 0 && <Empty>Aucune version publiée pour l'instant.</Empty>}
              {history.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">#{h.id} · {h.note || "Sans description"}</p>
                    <p className="text-xs text-muted">{new Date(h.created_at).toLocaleString("fr-FR")} · {h.name ?? "—"}</p>
                  </div>
                  {editable && <Btn small variant="outline" onClick={() => restore(h.id)}>Restaurer</Btn>}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
