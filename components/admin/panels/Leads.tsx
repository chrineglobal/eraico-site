"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Mail, Phone, Trash2, X } from "lucide-react";
import { api, can } from "../api";
import { Badge, Btn, Card, Empty } from "../ui";
import { useAdmin } from "../AdminApp";

interface Lead { id: number; ref: string; created_at: string; status: string; name: string; email: string; phone: string; company: string; services: string; budget: string; summary: string; notes: string | null; locale: string }

const STATUS: Record<string, { label: string; tone: "blue" | "amber" | "neutral" | "green" | "red" }> = {
  new: { label: "Nouveau", tone: "blue" }, contacted: { label: "Contacté", tone: "amber" }, quoted: { label: "Devis envoyé", tone: "neutral" },
  won: { label: "Gagné", tone: "green" }, lost: { label: "Perdu", tone: "red" },
};

export function Leads() {
  const { user } = useAdmin();
  const [items, setItems] = useState<Lead[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Lead | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api<{ items: Lead[]; counts: Record<string, number> }>(`admin.php?action=leads.list&status=${status}&q=${encodeURIComponent(q)}`)
      .then((r) => { setItems(r.items); setCounts(r.counts); })
      .finally(() => setLoading(false));
  }, [status, q]);
  useEffect(() => { const id = window.setTimeout(load, 250); return () => window.clearTimeout(id); }, [load]);

  const update = async (l: Lead, patch: { status?: string; notes?: string }) => {
    await api("admin.php?action=leads.update", { id: l.id, ...patch });
    const next = { ...l, ...patch } as Lead;
    setItems((xs) => xs.map((x) => (x.id === l.id ? next : x)));
    setOpen(next);
  };
  const remove = async (l: Lead) => {
    if (!window.confirm(`Supprimer définitivement la demande ${l.ref} ?`)) return;
    await api("admin.php?action=leads.delete", { id: l.id });
    setOpen(null); load();
  };
  const total = Object.values(counts).reduce((a, b) => a + Number(b), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setStatus("")} className={`rounded-full px-3.5 py-2 text-xs font-semibold ${status === "" ? "bg-navy text-white dark:bg-electric" : "bg-surface text-ink"}`}>Toutes ({total})</button>
        {Object.entries(STATUS).map(([k, v]) => (
          <button key={k} type="button" onClick={() => setStatus(k)} className={`rounded-full px-3.5 py-2 text-xs font-semibold ${status === k ? "bg-navy text-white dark:bg-electric" : "bg-surface text-ink"}`}>
            {v.label} ({counts[k] ?? 0})
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" aria-label="Rechercher une demande" className="min-h-[38px] w-48 rounded-full border border-line bg-card px-4 text-sm text-ink outline-none focus:border-electric" />
          <a href="/api/admin.php?action=leads.export" className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-line px-4 text-xs font-semibold text-ink hover:border-electric"><Download size={14} /> CSV</a>
        </div>
      </div>

      <Card>
        {loading && !items.length ? <p className="text-muted">Chargement…</p> : items.length === 0 ? (
          <Empty>Aucune demande pour l'instant. Elles apparaîtront ici dès qu'un visiteur enverra le formulaire de devis.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-[0.1em] text-muted">
                  <th className="py-2.5 pr-3">Date</th><th className="pr-3">Contact</th><th className="pr-3">Organisation</th><th className="pr-3">Services</th><th className="pr-3">Budget</th><th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {items.map((l) => (
                  <tr key={l.id} onClick={() => { setOpen(l); setNotes(l.notes ?? ""); }} className="cursor-pointer border-b border-line/60 text-ink hover:bg-surface/60">
                    <td className="py-3 pr-3 tabular-nums text-muted">{new Date(l.created_at).toLocaleDateString("fr-FR")}</td>
                    <td className="pr-3"><p className="font-semibold">{l.name}</p><p className="text-xs text-muted">{l.email}</p></td>
                    <td className="pr-3">{l.company || "—"}</td>
                    <td className="max-w-[220px] truncate pr-3">{l.services}</td>
                    <td className="pr-3">{l.budget || "—"}</td>
                    <td><Badge tone={STATUS[l.status]?.tone}>{STATUS[l.status]?.label ?? l.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {open && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(null)} aria-hidden="true" />
          <aside role="dialog" aria-modal="true" aria-label={`Demande ${open.ref}`} className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto bg-page shadow-2xl">
            <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-line bg-page px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">{open.ref}</p>
                <h2 className="mt-1 text-xl font-semibold text-ink">{open.name}</h2>
                <p className="text-sm text-muted">{open.company || "Particulier"} · {new Date(open.created_at).toLocaleString("fr-FR")}</p>
              </div>
              <button type="button" onClick={() => setOpen(null)} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface" aria-label="Fermer"><X size={18} /></button>
            </div>
            <div className="space-y-6 px-6 py-6">
              <div className="flex flex-wrap gap-2">
                <a href={`mailto:${open.email}?subject=${encodeURIComponent(`Votre demande ${open.ref} — ERAICO`)}`} className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-electric px-4 text-sm font-semibold text-white"><Mail size={16} /> Répondre</a>
                {open.phone && <a href={`tel:${open.phone.replace(/\s/g, "")}`} className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold text-ink"><Phone size={16} /> {open.phone}</a>}
                {open.phone && <a href={`https://wa.me/${open.phone.replace(/[^\d]/g, "")}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold text-ink">WhatsApp</a>}
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Statut</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(STATUS).map(([k, v]) => (
                    <button key={k} type="button" disabled={!can(user, "editor")} onClick={() => update(open, { status: k })} className={`rounded-full px-3.5 py-2 text-xs font-semibold disabled:opacity-60 ${open.status === k ? "bg-electric text-white" : "bg-surface text-ink"}`}>{v.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Détail de la demande</p>
                <pre className="whitespace-pre-wrap rounded-xl bg-surface p-4 font-sans text-sm leading-relaxed text-ink">{open.summary}</pre>
              </div>
              <div>
                <label htmlFor="lead-notes" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-muted">Notes internes</label>
                <textarea id="lead-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!can(user, "editor")} className="w-full rounded-xl border border-line bg-card p-3 text-sm text-ink outline-none focus:border-electric" placeholder="Appel prévu, budget confirmé, relance…" />
                <div className="mt-2 flex items-center justify-between">
                  {can(user, "editor") && <Btn small onClick={() => update(open, { notes })}>Enregistrer la note</Btn>}
                  {can(user, "admin") && <Btn small variant="danger" onClick={() => remove(open)}><Trash2 size={14} /> Supprimer</Btn>}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
