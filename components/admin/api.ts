"use client";

let csrf = "";
export const setCsrf = (t: string) => { csrf = t; };

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

/** Appel à l'API d'administration (cookie de session + jeton CSRF). */
export async function api<T = Record<string, unknown>>(path: string, body?: unknown, method?: string): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(`/api/${path}`, {
    method: method ?? (body !== undefined ? "POST" : "GET"),
    credentials: "same-origin",
    headers: { ...(isForm ? {} : { "Content-Type": "application/json" }), "X-CSRF": csrf },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; message?: string };
  if (!res.ok || json.ok === false) throw new ApiError(res.status, json.error ?? "error", json.message || `Erreur ${res.status}`);
  return json as T;
}

export type Role = "admin" | "editor" | "viewer";
export interface User { id: number; email: string; name: string; role: Role; active?: number; created_at?: string; last_login?: string | null }
export const ROLE_LABEL: Record<Role, string> = { admin: "Administrateur", editor: "Éditeur", viewer: "Lecteur" };
export const can = (u: User | null, r: Role) => !!u && ({ admin: 3, editor: 2, viewer: 1 }[u.role] >= { admin: 3, editor: 2, viewer: 1 }[r]);
