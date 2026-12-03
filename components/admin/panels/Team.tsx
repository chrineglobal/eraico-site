"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, ROLE_LABEL, type Role, type User } from "../api";
import { Badge, Btn, Card, Empty, Input, Select, Toggle } from "../ui";
import { useAdmin } from "../AdminApp";

const ROLE_HELP: Record<Role, string> = {
  admin: "Tout gérer : contenu, réglages, destinataires, utilisateurs, suppression.",
  editor: "Modifier textes, sections, éléments et suivre les demandes.",
  viewer: "Consulter statistiques et demandes, sans rien modifier.",
};

export function UsersPanel() {
  const { user: me } = useAdmin();
  const [items, setItems] = useState<User[]>([]);
  const [edit, setEdit] = useState<(Partial<User> & { password?: string }) | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ items: User[] }>("admin.php?action=users.list").then((r) => setItems(r.items)), []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!edit) return;
    setBusy(true); setErr("");
    try { await api("admin.php?action=users.save", { ...edit, active: edit.active ?? 1 }); setEdit(null); load(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const remove = async (u: User) => {
    if (!window.confirm(`Supprimer le compte de ${u.name} ?`)) return;
    await api("admin.php?action=users.delete", { id: u.id }); load();
  };

  return (
    <div className="space-y-6">
      <Card title="Comptes" action={<Btn small onClick={() => setEdit({ role: "editor", active: 1, name: "", email: "", password: "" })}><Plus size={14} /> Ajouter</Btn>}>
        <ul className="divide-y divide-line">
          {items.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-electric text-sm font-bold text-white">{u.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{u.name} {u.id === me?.id && <span className="text-xs font-normal text-muted">(vous)</span>}</p>
                <p className="truncate text-xs text-muted">{u.email} · dernière connexion : {u.last_login ? new Date(u.last_login).toLocaleString("fr-FR") : "jamais"}</p>
              </div>
              <Badge tone={u.role === "admin" ? "blue" : "neutral"}>{ROLE_LABEL[u.role]}</Badge>
              {!u.active && <Badge tone="red">Désactivé</Badge>}
              <button type="button" onClick={() => setEdit({ ...u, password: "" })} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface" aria-label={`Modifier ${u.name}`}><Pencil size={15} /></button>
              {u.id !== me?.id && <button type="button" onClick={() => remove(u)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface" aria-label={`Supprimer ${u.name}`}><Trash2 size={15} /></button>}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Rôles">
        <ul className="space-y-2 text-sm">{(Object.keys(ROLE_HELP) as Role[]).map((r) => <li key={r} className="text-ink"><strong>{ROLE_LABEL[r]}</strong> — <span className="text-muted">{ROLE_HELP[r]}</span></li>)}</ul>
      </Card>

      {edit && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setEdit(null)} aria-hidden="true" />
          <div role="dialog" aria-modal="true" aria-label="Compte utilisateur" className="relative w-full max-w-md space-y-4 rounded-2xl bg-page p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-ink">{edit.id ? "Modifier le compte" : "Nouveau compte"}</h2>
            <Input label="Nom complet" value={edit.name ?? ""} onChange={(v) => setEdit({ ...edit, name: v })} />
            <Input label="E-mail (identifiant)" type="email" value={edit.email ?? ""} onChange={(v) => setEdit({ ...edit, email: v })} />
            <Select label="Rôle" value={(edit.role ?? "editor") as Role} onChange={(v) => setEdit({ ...edit, role: v })} options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))} />
            <Input label={edit.id ? "Nouveau mot de passe (laisser vide pour ne pas changer)" : "Mot de passe initial"} type="password" value={edit.password ?? ""} onChange={(v) => setEdit({ ...edit, password: v })} hint="10 caractères minimum. Communiquez-le à la personne de façon sûre." />
            <Toggle label="Compte actif" checked={(edit.active ?? 1) === 1} onChange={(v) => setEdit({ ...edit, active: v ? 1 : 0 })} />
            {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
            <div className="flex justify-end gap-2"><Btn variant="ghost" onClick={() => setEdit(null)}>Annuler</Btn><Btn busy={busy} onClick={save}>Enregistrer</Btn></div>
          </div>
        </div>
      )}
    </div>
  );
}

const ACTION_LABEL: Record<string, string> = {
  setup: "Installation", login: "Connexion", logout: "Déconnexion", password: "Mot de passe modifié", "content.save": "Textes publiés", "content.restore": "Version restaurée",
  "settings.save": "Réglages publiés", "leads.update": "Demande mise à jour", "leads.delete": "Demande supprimée", "users.create": "Compte créé", "users.update": "Compte modifié",
  "users.delete": "Compte supprimé", upload: "Image importée",
};

export function ActivityPanel() {
  const [items, setItems] = useState<{ ts: string; user_name: string; action: string; detail: string }[] | null>(null);
  useEffect(() => { api<{ items: typeof items }>("admin.php?action=audit").then((r) => setItems(r.items)); }, []);
  if (!items) return <p className="text-muted">Chargement…</p>;
  return (
    <Card title="200 dernières actions">
      {items.length === 0 ? <Empty>Aucune action enregistrée.</Empty> : (
        <ul className="divide-y divide-line">
          {items.map((a, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="w-36 shrink-0 tabular-nums text-muted">{new Date(a.ts).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
              <span className="font-semibold text-ink">{a.user_name}</span>
              <span className="text-ink">{ACTION_LABEL[a.action] ?? a.action}</span>
              {a.detail && <span className="truncate text-muted">— {a.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function AccountPanel() {
  const { user } = useAdmin();
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (f.next !== f.confirm) return setMsg("Les deux nouveaux mots de passe ne correspondent pas.");
    setBusy(true); setMsg("");
    try { await api("auth.php?action=password", { current: f.current, next: f.next }); setMsg("Mot de passe modifié."); setF({ current: "", next: "", confirm: "" }); }
    catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="max-w-lg space-y-6">
      <Card title="Profil">
        <p className="text-ink"><strong>{user?.name}</strong></p>
        <p className="text-sm text-muted">{user?.email} · {user ? ROLE_LABEL[user.role] : ""}</p>
      </Card>
      <Card title="Changer de mot de passe">
        <div className="space-y-4">
          <Input label="Mot de passe actuel" type="password" value={f.current} onChange={(v) => setF({ ...f, current: v })} />
          <Input label="Nouveau mot de passe" type="password" value={f.next} onChange={(v) => setF({ ...f, next: v })} hint="10 caractères minimum." />
          <Input label="Confirmer le nouveau mot de passe" type="password" value={f.confirm} onChange={(v) => setF({ ...f, confirm: v })} />
          {msg && <p className="text-sm text-ink" role="status">{msg}</p>}
          <Btn busy={busy} onClick={submit}>Mettre à jour</Btn>
        </div>
      </Card>
    </div>
  );
}
