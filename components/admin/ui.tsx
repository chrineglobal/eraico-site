"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

/* ---------- Primitives ---------- */
export function Card({ title, action, children, className = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-card p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Btn({ children, onClick, variant = "primary", disabled, busy, type = "button", small }: {
  children: ReactNode; onClick?: () => void; variant?: "primary" | "ghost" | "danger" | "outline"; disabled?: boolean; busy?: boolean; type?: "button" | "submit"; small?: boolean;
}) {
  const v = {
    primary: "bg-electric text-white hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy",
    outline: "border border-line text-ink hover:border-electric hover:text-accent",
    ghost: "text-ink hover:bg-surface",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled || busy} className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${small ? "min-h-[36px] px-3.5 text-xs" : "min-h-[42px] px-5 text-sm"} ${v}`}>
      {busy && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Input({ label, value, onChange, type = "text", placeholder, textarea, hint, disabled }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; textarea?: boolean; hint?: string; disabled?: boolean;
}) {
  const id = useMemo(() => "f" + Math.random().toString(36).slice(2, 8), []);
  const cls = "w-full rounded-xl border border-line bg-page px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/15 disabled:opacity-60";
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-muted">{label}</label>
      {textarea ? (
        <textarea id={id} rows={3} value={value} disabled={disabled} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${cls} resize-y`} />
      ) : (
        <input id={id} type={type} value={value} disabled={disabled} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cls} />
      )}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }) {
  return (
    <label className={`flex items-start justify-between gap-4 rounded-xl border border-line bg-page p-4 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-electric" : "bg-line"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}

export function Select<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="w-full rounded-xl border border-line bg-page px-3.5 py-2.5 text-sm text-ink outline-none focus:border-electric">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "blue" | "green" | "amber" | "red" }) {
  const t = {
    neutral: "bg-surface text-ink",
    blue: "bg-electric/12 text-accent",
    green: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    amber: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    red: "bg-red-500/12 text-red-700 dark:text-red-300",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${t}`}>{children}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</p>;
}

/* ---------- Visualisations (une seule teinte : bleu électrique, cyan en mode sombre) ---------- */
const fmt = (n: number) => n.toLocaleString("fr-FR");

/** Courbe quotidienne avec réticule et info-bulle au survol. */
export function LineChart({ data, label, valueKey }: { data: { day: string; [k: string]: number | string }[]; label: string; valueKey: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 220, P = { l: 36, r: 12, t: 12, b: 26 };
  const vals = data.map((d) => Number(d[valueKey]) || 0);
  const max = Math.max(4, ...vals);
  const nice = Math.ceil(max / 4) * 4;
  const x = (i: number) => P.l + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v / nice) * (H - P.t - P.b);
  const path = vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${path} L${x(vals.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, nice / 4, nice / 2, (3 * nice) / 4, nice];
  const step = Math.ceil(data.length / 6);
  const dayLabel = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full text-electric dark:text-cyan"
        role="img"
        aria-label={`${label} par jour`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, i)));
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth="1" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="fill-muted text-[11px]">{fmt(t)}</text>
          </g>
        ))}
        {data.map((d, i) => i % step === 0 && (
          <text key={d.day} x={x(i)} y={H - 6} textAnchor="middle" className="fill-muted text-[11px]">{dayLabel(d.day)}</text>
        ))}
        <path d={area} fill="currentColor" opacity="0.1" />
        <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} className="stroke-muted" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(vals[hover])} r="5" fill="currentColor" className="stroke-card" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-lg" style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 60px), calc(100% - 130px))` }}>
          <p className="text-muted">{dayLabel(data[hover].day)}</p>
          <p className="font-semibold text-ink">{fmt(vals[hover])} {label.toLowerCase()}</p>
        </div>
      )}
    </div>
  );
}

/** Classement en barres horizontales, valeur écrite à droite. */
export function BarList({ items, empty = "Pas encore de données" }: { items: { label: string; n: number }[]; empty?: string }) {
  if (!items?.length) return <Empty>{empty}</Empty>;
  const max = Math.max(...items.map((i) => Number(i.n)));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label} title={`${i.label} : ${fmt(Number(i.n))}`}>
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-ink">{i.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">{fmt(Number(i.n))}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-electric dark:bg-cyan" style={{ width: `${Math.max(2, (Number(i.n) / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Entonnoir du formulaire de devis : barres décroissantes + taux de passage. */
export function Funnel({ steps }: { steps: { label: string; n: number }[] }) {
  const first = steps[0]?.n || 0;
  if (!first) return <Empty>Aucune ouverture du formulaire sur la période</Empty>;
  return (
    <ol className="space-y-2">
      {steps.map((s, i) => {
        const pct = first ? Math.round((s.n / first) * 100) : 0;
        return (
          <li key={s.label} className="grid grid-cols-[110px_1fr_70px] items-center gap-3 text-sm" title={`${s.label} : ${s.n} sessions (${pct} %)`}>
            <span className="truncate text-muted">{i + 1}. {s.label}</span>
            <div className="h-6 overflow-hidden rounded-md bg-surface">
              <div className="flex h-full items-center rounded-md bg-electric/85 px-2 text-xs font-semibold text-white dark:bg-cyan dark:text-navy" style={{ width: `${Math.max(pct, 4)}%` }}>{s.n}</div>
            </div>
            <span className="text-right font-semibold tabular-nums text-ink">{pct} %</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Kpi({ label, value, prev, suffix = "" }: { label: string; value: number; prev?: number; suffix?: string }) {
  const delta = prev === undefined ? null : prev === 0 ? (value > 0 ? 100 : 0) : Math.round(((value - prev) / prev) * 100);
  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-ink tabular-nums">{fmt(value)}{suffix}</p>
      {delta !== null && (
        <p className={`mt-1 text-xs font-semibold ${delta > 0 ? "text-emerald-600 dark:text-emerald-400" : delta < 0 ? "text-red-600 dark:text-red-400" : "text-muted"}`}>
          {delta > 0 ? "▲" : delta < 0 ? "▼" : "■"} {Math.abs(delta)} % vs période précédente
        </p>
      )}
    </div>
  );
}
