"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Radio } from "lucide-react";
import { api } from "../api";
import { BarList, Card, Empty, Funnel, Kpi, LineChart, Badge } from "../ui";

export interface Stats {
  days: number;
  kpi: { visitors: number; visitorsPrev: number; pageviews: number; pageviewsPrev: number; sessions: number; leads: number; leadsPrev: number; conversion: number; live: number };
  series: { day: string; visitors: number; pageviews: number; leads: number }[];
  sources: { label: string; n: number }[]; devices: { label: string; n: number }[]; browsers: { label: string; n: number }[];
  os: { label: string; n: number }[]; langs: { label: string; n: number }[]; themes: { label: string; n: number }[];
  clicks: { label: string; n: number }[]; sections: { label: string; n: number }[]; funnel: { label: string; n: number }[];
  recent: { ts: number; type: string; label: string; path: string; source: string; device: string; browser: string; lang: string }[];
}

const SECTION_LABEL: Record<string, string> = {
  hero: "Accueil", impact: "L'Afrique en mouvement", founder_guia: "Mot du PDG", pillars: "Trois pôles", founder_christian: "Vision du CTO",
  services: "Services numériques", work: "Réalisations", founder_princewill: "Mot du CEO", audience: "Solutions par profil", trust: "Méthode & chiffres",
  team: "Équipe", cta: "Bandeau d'appel", contact: "Contact",
};
const TYPE_LABEL: Record<string, string> = { pageview: "Visite", click: "Clic", section: "Section vue", quote_open: "Devis ouvert", quote_step: "Étape devis", quote_submit: "Devis envoyé", theme: "Thème", lang: "Langue" };

function useStats(days: number) {
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let alive = true;
    const load = () => api<Stats>(`admin.php?action=stats&days=${days}`).then((r) => alive && setS(r)).catch((e) => alive && setErr(e.message));
    load();
    const id = window.setInterval(load, 60_000);
    return () => { alive = false; window.clearInterval(id); };
  }, [days]);
  return { s, err };
}

function RangePicker({ days, setDays }: { days: number; setDays: (d: number) => void }) {
  return (
    <div className="inline-flex rounded-full bg-surface p-1" role="group" aria-label="Période">
      {[7, 30, 90, 365].map((d) => (
        <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d} className={`min-h-[34px] rounded-full px-3.5 text-xs font-semibold ${days === d ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
          {d === 365 ? "12 mois" : `${d} j`}
        </button>
      ))}
    </div>
  );
}

export function Overview({ onOpen }: { onOpen: (p: "analytics" | "leads") => void }) {
  const [days, setDays] = useState(30);
  const { s, err } = useStats(days);
  if (err) return <Empty>{err}</Empty>;
  if (!s) return <p className="text-muted">Chargement des statistiques…</p>;
  const k = s.kpi;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge tone={k.live ? "green" : "neutral"}><Radio size={12} aria-hidden="true" /> {k.live} visiteur{k.live > 1 ? "s" : ""} en ce moment</Badge>
        <RangePicker days={days} setDays={setDays} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Visiteurs" value={k.visitors} prev={k.visitorsPrev} />
        <Kpi label="Pages vues" value={k.pageviews} prev={k.pageviewsPrev} />
        <Kpi label="Demandes de devis" value={k.leads} prev={k.leadsPrev} />
        <Kpi label="Taux de conversion" value={k.conversion} suffix=" %" />
      </div>
      <Card title="Visiteurs par jour" action={<button type="button" onClick={() => onOpen("analytics")} className="inline-flex items-center gap-1 text-sm font-semibold text-accent">Détails <ArrowRight size={14} /></button>}>
        <LineChart data={s.series} valueKey="visitors" label="Visiteurs" />
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Provenance des visiteurs"><BarList items={s.sources} /></Card>
        <Card title="Parcours du formulaire de devis" action={<button type="button" onClick={() => onOpen("leads")} className="inline-flex items-center gap-1 text-sm font-semibold text-accent">Demandes <ArrowRight size={14} /></button>}>
          <Funnel steps={s.funnel} />
        </Card>
      </div>
    </div>
  );
}

export function Analytics() {
  const [days, setDays] = useState(30);
  const { s, err } = useStats(days);
  if (err) return <Empty>{err}</Empty>;
  if (!s) return <p className="text-muted">Chargement…</p>;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Statistiques anonymes, sans cookie, hébergées sur votre serveur. Mise à jour chaque minute.</p>
        <RangePicker days={days} setDays={setDays} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Pages vues par jour"><LineChart data={s.series} valueKey="pageviews" label="Pages vues" /></Card>
        <Card title="Demandes de devis par jour"><LineChart data={s.series} valueKey="leads" label="Demandes" /></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Sources"><BarList items={s.sources} /></Card>
        <Card title="Appareils"><BarList items={s.devices} /></Card>
        <Card title="Navigateurs"><BarList items={s.browsers} /></Card>
        <Card title="Systèmes"><BarList items={s.os} /></Card>
        <Card title="Langues des navigateurs"><BarList items={s.langs} /></Card>
        <Card title="Mode d'affichage"><BarList items={s.themes.map((t) => ({ ...t, label: t.label === "dark" ? "Sombre" : t.label === "light" ? "Clair" : t.label }))} /></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Sections les plus vues (sessions)"><BarList items={s.sections.map((x) => ({ ...x, label: SECTION_LABEL[x.label] ?? x.label }))} /></Card>
        <Card title="Boutons et liens les plus cliqués"><BarList items={s.clicks} /></Card>
      </div>
      <Card title="Entonnoir du formulaire de devis"><Funnel steps={s.funnel} /></Card>
      <Card title="Activité récente">
        {s.recent.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr className="border-b border-line text-xs uppercase tracking-[0.1em] text-muted"><th className="py-2 pr-3">Heure</th><th className="pr-3">Évènement</th><th className="pr-3">Détail</th><th className="pr-3">Source</th><th>Appareil</th></tr></thead>
              <tbody>
                {s.recent.map((r, i) => (
                  <tr key={i} className="border-b border-line/60 text-ink">
                    <td className="py-2 pr-3 tabular-nums text-muted">{new Date(r.ts * 1000).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="pr-3">{TYPE_LABEL[r.type] ?? r.type}</td>
                    <td className="max-w-[220px] truncate pr-3">{r.type === "section" ? SECTION_LABEL[r.label] ?? r.label : r.label || r.path}</td>
                    <td className="pr-3">{r.source || "(direct)"}</td>
                    <td>{r.device} · {r.browser}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>Aucune activité pour l'instant</Empty>}
      </Card>
    </div>
  );
}
