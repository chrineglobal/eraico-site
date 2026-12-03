"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { can } from "../api";
import { Badge, Btn, Card, Empty, Input, Select } from "../ui";
import { ImageField } from "../ImageField";
import { useAdmin } from "../AdminApp";
import { defaultWorks, type MockKind, type Work } from "@/lib/works";

const MOCK_LABEL: Record<MockKind, string> = { dashboard: "Tableau de bord / logiciel", mobile: "Application mobile", market: "Plateforme / marketplace", website: "Site web" };
const blank = (): Work => ({ id: Math.random().toString(36).slice(2, 10), name: "", category: { fr: "", en: "" }, text: { fr: "", en: "" }, tags: [], url: "", image: "", status: "live", mock: "website" });

export function WorksPanel() {
  const { settings, save, user } = useAdmin();
  const editable = can(user, "editor");
  const current = (): Work[] => structuredClone((settings?.public?.works as Work[] | null) ?? defaultWorks());
  const [list, setList] = useState<Work[]>(current);
  const [edit, setEdit] = useState<{ w: Work; index: number | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { setList(current()); }, [settings]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = JSON.stringify(list) !== JSON.stringify(current());
  const publish = async (next = list) => {
    setBusy(true); setMsg("");
    try { await save({ public: { works: next } }); setMsg("Réalisations publiées sur l'accueil."); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };
  const move = (i: number, d: -1 | 1) => { const n = [...list]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setList(n); };
  const commitEdit = () => {
    if (!edit || !edit.w.name.trim()) return;
    const n = [...list];
    edit.w.tags = edit.w.tags.map((t) => t.trim()).filter(Boolean);
    if (edit.index === null) n.push(edit.w); else n[edit.index] = edit.w;
    setList(n); setEdit(null);
  };
  const remove = (i: number) => { if (window.confirm(`Supprimer « ${list[i].name} » des réalisations ?`)) setList(list.filter((_, k) => k !== i)); };

  return (
    <div className="space-y-6">
      <Card title="Réalisations affichées sur l'accueil" action={editable && <Btn small onClick={() => setEdit({ w: blank(), index: null })}><Plus size={14} /> Ajouter</Btn>}>
        <p className="mb-4 text-sm text-muted">Ajoutez vos projets, changez l'ordre avec les flèches, masquez-en un temporairement avec l'œil. Sans image, une maquette stylisée aux couleurs ERAICO est affichée.</p>
        {list.length === 0 ? <Empty>Aucune réalisation : la section est masquée sur l&apos;accueil.</Empty> : (
          <ul className="space-y-2">
            {list.map((w, i) => (
              <li key={w.id} className={`flex flex-wrap items-center gap-3 rounded-xl border border-line p-3 sm:flex-nowrap ${w.hidden ? "bg-surface/60 opacity-60" : "bg-page"}`}>
                <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-electric to-navy">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {w.image && <img src={w.image} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{w.name}</p>
                  <p className="truncate text-xs text-muted">{w.category.fr}{w.url ? ` · ${w.url.replace(/^https?:\/\//, "")}` : ""}</p>
                </div>
                <Badge tone={w.status === "live" ? "green" : "amber"}>{w.status === "live" ? "En ligne" : "En développement"}</Badge>
                {editable && (
                  <div className="flex items-center">
                    <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30" aria-label="Monter"><ArrowUp size={15} /></button>
                    <button type="button" disabled={i === list.length - 1} onClick={() => move(i, 1)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30" aria-label="Descendre"><ArrowDown size={15} /></button>
                    <button type="button" onClick={() => setList(list.map((x, k) => (k === i ? { ...x, hidden: !x.hidden } : x)))} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface" aria-label={w.hidden ? "Afficher" : "Masquer"}>{w.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                    <button type="button" onClick={() => setEdit({ w: structuredClone(w), index: i })} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface" aria-label={`Modifier ${w.name}`}><Pencil size={15} /></button>
                    <button type="button" onClick={() => remove(i)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40" aria-label={`Supprimer ${w.name}`}><Trash2 size={15} /></button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
        {dirty && !msg && <p className="text-sm text-muted">Modifications non publiées</p>}
        <Btn busy={busy} disabled={!dirty || !editable} onClick={() => publish()}><Save size={16} /> Publier</Btn>
      </div>

      {edit && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setEdit(null)} aria-hidden="true" />
          <div role="dialog" aria-modal="true" aria-label="Réalisation" className="relative max-h-[92dvh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-2xl bg-page p-6 shadow-2xl sm:rounded-2xl">
            <h2 className="text-lg font-semibold text-ink">{edit.index === null ? "Nouvelle réalisation" : "Modifier la réalisation"}</h2>
            <Input label="Nom du projet *" value={edit.w.name} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, name: v } })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Catégorie (FR)" placeholder="Application mobile · Santé" value={edit.w.category.fr} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, category: { ...edit.w.category, fr: v } } })} />
              <Input label="Catégorie (EN)" placeholder="Mobile app · Health" value={edit.w.category.en} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, category: { ...edit.w.category, en: v } } })} />
              <Input label="Description (FR)" textarea value={edit.w.text.fr} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, text: { ...edit.w.text, fr: v } } })} />
              <Input label="Description (EN)" textarea value={edit.w.text.en} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, text: { ...edit.w.text, en: v } } })} />
            </div>
            <Input label="Technologies / étiquettes (séparées par des virgules, 6 max.)" value={edit.w.tags.join(", ")} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, tags: v.split(",").map((t) => t.trimStart()).slice(0, 6) } })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Lien du projet (facultatif)" placeholder="https://…" value={edit.w.url} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, url: v.trim() } })} />
              <Select label="Statut" value={edit.w.status} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, status: v } })} options={[{ value: "live", label: "En ligne" }, { value: "progress", label: "En développement" }]} />
            </div>
            <ImageField label="Capture d'écran (facultatif, format paysage)" value={edit.w.image} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, image: v } })} />
            {!edit.w.image && <Select label="Maquette affichée sans image" value={edit.w.mock} onChange={(v) => setEdit({ ...edit, w: { ...edit.w, mock: v } })} options={(Object.keys(MOCK_LABEL) as MockKind[]).map((k) => ({ value: k, label: MOCK_LABEL[k] }))} />}
            <div className="flex justify-end gap-2 pt-2">
              <Btn variant="ghost" onClick={() => setEdit(null)}>Annuler</Btn>
              <Btn disabled={!edit.w.name.trim()} onClick={commitEdit}>{edit.index === null ? "Ajouter à la liste" : "Valider"}</Btn>
            </div>
            <p className="text-xs text-muted">Pensez à cliquer sur « Publier » ensuite pour mettre l&apos;accueil à jour.</p>
          </div>
        </div>
      )}
    </div>
  );
}
