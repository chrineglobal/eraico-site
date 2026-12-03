"use client";

import { useRef, useState } from "react";
import { ImageUp, X } from "lucide-react";
import { api } from "./api";
import { Btn } from "./ui";

/** Champ image : import (JPG, PNG, WebP ≤ 5 Mo) ou adresse collée. */
export function ImageField({ label, value, onChange, disabled, hint }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean; hint?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const upload = async (f: File) => {
    setBusy(true); setErr("");
    try { const fd = new FormData(); fd.append("file", f); const r = await api<{ url: string }>("admin.php?action=upload", fd); onChange(r.url); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink">{label}</p>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {value ? (
          <div className="relative aspect-[16/9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" className="h-full w-full object-cover" />
            {!disabled && (
              <button type="button" onClick={() => onChange("")} className="absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-navy/80 text-white hover:bg-navy" aria-label="Retirer l'image"><X size={16} /></button>
            )}
          </div>
        ) : (
          <button type="button" disabled={disabled || busy} onClick={() => input.current?.click()} className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 text-sm text-muted hover:text-accent">
            <ImageUp size={26} aria-hidden="true" /> {busy ? "Import en cours…" : "Importer une image"}
          </button>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder="ou collez l'adresse d'une image" className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-line bg-page px-3 text-xs text-ink outline-none focus:border-electric" aria-label={`${label} — adresse`} />
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        {value && <Btn small variant="outline" busy={busy} disabled={disabled} onClick={() => input.current?.click()}><ImageUp size={14} /> Remplacer</Btn>}
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {err && <p className="mt-1 text-xs text-red-600" role="alert">{err}</p>}
    </div>
  );
}
