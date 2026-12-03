"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Bold, CheckCircle2, Circle, Code, ExternalLink, Eye, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Pencil, Plus, Quote, Search, Star, Trash2,
} from "lucide-react";
import { api, can } from "../api";
import { Badge, Btn, Card, Empty, Input, Select, Toggle } from "../ui";
import { ImageField } from "../ImageField";
import { useAdmin } from "../AdminApp";

type State = "draft" | "published" | "scheduled";
interface Row { id: number; slug: string; title: string; excerpt: string; cover: string; category: string; author: string; lang: string; status: string; featured: number; published_at: string | null; updated_at: string; state: State; views: number; minutes: number; words: number }
interface Post {
  id?: number; slug: string; title: string; excerpt: string; content: string; cover: string; cover_alt: string; category: string; tags: string; author: string;
  lang: "fr" | "en"; status: "draft" | "published"; featured: number; seo_title: string; seo_description: string; focus_kw: string; published_at: string | null; updated_at?: string;
}

const STATE: Record<State, { label: string; tone: "neutral" | "green" | "amber" }> = {
  draft: { label: "Brouillon", tone: "neutral" }, published: { label: "Publié", tone: "green" }, scheduled: { label: "Programmé", tone: "amber" },
};
const AUTHORS = ["Équipe ERAICO", "Guia Emmanuel", "Che Princewill", "Christian Nanga"];

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function BlogPanel() {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  return editing === null ? <PostList onEdit={setEditing} /> : <PostEditor id={editing} onBack={() => setEditing(null)} onSaved={(id) => setEditing(id)} />;
}

/* ===================== Liste ===================== */
function PostList({ onEdit }: { onEdit: (id: number | "new") => void }) {
  const { user } = useAdmin();
  const editable = can(user, "editor");
  const [items, setItems] = useState<Row[] | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<State | "all">("all");
  const load = useCallback(() => api<{ items: Row[] }>("posts.php?action=list").then((r) => setItems(r.items)), []);
  useEffect(() => { load(); }, [load]);

  const remove = async (r: Row) => {
    if (!window.confirm(`Supprimer définitivement « ${r.title} » ?\nL'article disparaîtra du site et de Google.`)) return;
    await api("posts.php?action=delete", { id: r.id }); load();
  };

  if (!items) return <p className="text-muted">Chargement…</p>;
  const counts = { all: items.length, published: 0, scheduled: 0, draft: 0 } as Record<State | "all", number>;
  items.forEach((r) => counts[r.state]++);
  const shown = items.filter((r) => (filter === "all" || r.state === filter) && (!q || `${r.title} ${r.category} ${r.author}`.toLowerCase().includes(q.toLowerCase())));
  const totalViews = items.reduce((a, r) => a + r.views, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Articles publiés</p><p className="mt-2 text-3xl font-bold text-ink">{counts.published}</p></Card>
        <Card><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Brouillons & programmés</p><p className="mt-2 text-3xl font-bold text-ink">{counts.draft + counts.scheduled}</p></Card>
        <Card><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Lectures totales</p><p className="mt-2 text-3xl font-bold text-ink">{totalViews.toLocaleString("fr-FR")}</p></Card>
      </div>

      <Card
        title="Articles"
        action={<div className="flex gap-2"><a href="/blog/" target="_blank" rel="noopener" className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line px-3.5 text-xs font-semibold text-ink hover:border-electric"><ExternalLink size={14} /> Voir le blog</a>{editable && <Btn small onClick={() => onEdit("new")}><Plus size={14} /> Nouvel article</Btn>}</div>}
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1 rounded-full bg-surface p-1">
            {(["all", "published", "scheduled", "draft"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${filter === k ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                {k === "all" ? "Tous" : STATE[k].label + "s"} <span className="text-muted">{counts[k]}</span>
              </button>
            ))}
          </div>
          <label className="relative ml-auto w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un article" aria-label="Rechercher un article" className="min-h-[40px] w-full rounded-full border border-line bg-page pl-9 pr-3 text-sm text-ink outline-none focus:border-electric" />
          </label>
        </div>
        {shown.length === 0 ? <Empty>{items.length ? "Aucun article ne correspond." : "Aucun article. Créez le premier !"}</Empty> : (
          <ul className="divide-y divide-line">
            {shown.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-4 py-3.5 sm:flex-nowrap">
                <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-surface">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.cover && <img src={r.cover} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onEdit(r.id)} className="block max-w-full truncate text-left font-semibold text-ink hover:text-accent">
                    {r.featured ? <Star size={14} className="mr-1 inline -translate-y-px fill-amber-400 text-amber-400" aria-label="À la une" /> : null}{r.title}
                  </button>
                  <p className="mt-0.5 truncate text-xs text-muted">{[r.category, r.author, `${r.minutes} min`, r.lang.toUpperCase()].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted">
                  <Badge tone={STATE[r.state].tone}>{STATE[r.state].label}</Badge>
                  <span className="w-24 tabular-nums">{fmt(r.published_at)}</span>
                  <span className="inline-flex w-14 items-center gap-1 tabular-nums" title="Lectures"><Eye size={13} aria-hidden="true" /> {r.views}</span>
                </div>
                <div className="flex items-center">
                  {r.state === "published" && <a href={`/blog/${r.slug}/`} target="_blank" rel="noopener" className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface" aria-label={`Voir ${r.title}`}><ExternalLink size={15} /></a>}
                  <button type="button" onClick={() => onEdit(r.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface" aria-label={`Modifier ${r.title}`}><Pencil size={15} /></button>
                  {editable && <button type="button" onClick={() => remove(r)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40" aria-label={`Supprimer ${r.title}`}><Trash2 size={15} /></button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

/* ===================== Éditeur ===================== */
const EMPTY: Post = { slug: "", title: "", excerpt: "", content: "", cover: "", cover_alt: "", category: "", tags: "", author: "Équipe ERAICO", lang: "fr", status: "draft", featured: 0, seo_title: "", seo_description: "", focus_kw: "", published_at: null };

function seoChecks(p: Post) {
  const kw = p.focus_kw.trim().toLowerCase();
  const title = (p.seo_title || `${p.title} | ERAICO`);
  const desc = p.seo_description || p.excerpt;
  const words = p.content.replace(/[#>*_`\-[\]()!|]/g, " ").split(/\s+/).filter(Boolean).length;
  const h2 = (p.content.match(/^##\s+/gm) || []).length;
  const firstPara = p.content.split(/\n\s*\n/).find((b) => b.trim() && !b.trim().startsWith("#")) ?? "";
  const has = (s: string) => !!kw && s.toLowerCase().includes(kw);
  const kwSlug = slugify(kw);
  return [
    { ok: !!kw, label: "Mot-clé principal défini", tip: "Le terme que vos clients tapent dans Google (ex. « panneau solaire Douala »)." },
    { ok: has(title), label: "Mot-clé dans le titre SEO" },
    { ok: has(desc), label: "Mot-clé dans la description" },
    { ok: !!kwSlug && p.slug.includes(kwSlug), label: "Mot-clé dans l'adresse (lien)" },
    { ok: has(firstPara), label: "Mot-clé dans le premier paragraphe" },
    { ok: title.length >= 30 && title.length <= 62, label: `Titre SEO entre 30 et 60 caractères (${title.length})` },
    { ok: desc.length >= 120 && desc.length <= 160, label: `Description entre 120 et 160 caractères (${desc.length})` },
    { ok: words >= 600, label: `Au moins 600 mots (${words})`, tip: "Les articles complets se classent mieux." },
    { ok: h2 >= 2, label: `Au moins 2 intertitres H2 (${h2})` },
    { ok: !!p.cover && p.cover_alt.trim().length >= 5, label: "Image de couverture avec texte alternatif" },
    { ok: /\]\(\/(?!\/)/.test(p.content), label: "Au moins un lien interne (vers vos services, un autre article…)" },
    { ok: /\]\(https?:\/\//.test(p.content), label: "Au moins un lien vers une source externe fiable" },
  ];
}

function PostEditor({ id, onBack, onSaved }: { id: number | "new"; onBack: () => void; onSaved: (id: number) => void }) {
  const { user } = useAdmin();
  const editable = can(user, "editor");
  const [post, setPost] = useState<Post | null>(id === "new" ? { ...EMPTY, author: AUTHORS[0] } : null);
  const [saved, setSaved] = useState<string>(id === "new" ? JSON.stringify({ ...EMPTY, author: AUTHORS[0] }) : "");
  const [slugTouched, setSlugTouched] = useState(id !== "new");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [cats, setCats] = useState<string[]>([]);
  const area = useRef<HTMLTextAreaElement>(null);
  const imgInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<{ categories: string[] }>("posts.php?action=list").then((r) => setCats(r.categories)).catch(() => {});
    if (id === "new") return;
    api<{ post: Post }>(`posts.php?action=get&id=${id}`).then((r) => { setPost(r.post); setSaved(JSON.stringify(r.post)); });
  }, [id]);

  const dirty = !!post && JSON.stringify(post) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  useEffect(() => {
    if (tab !== "preview" || !post) return;
    api<{ html: string }>("posts.php?action=preview", { content: post.content }).then((r) => setPreview(r.html)).catch(() => setPreview("<p>Aperçu indisponible.</p>"));
  }, [tab, post?.content]); // eslint-disable-line react-hooks/exhaustive-deps

  const checks = useMemo(() => (post ? seoChecks(post) : []), [post]);
  if (!post) return <p className="text-muted">Chargement…</p>;
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const set = (patch: Partial<Post>) => setPost((p) => (p ? { ...p, ...patch } : p));
  const setTitle = (title: string) => set(slugTouched ? { title } : { title, slug: slugify(title) });

  /* Barre d'outils Markdown */
  const wrap = (before: string, after = before, placeholder = "texte") => {
    const el = area.current; if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const sel = value.slice(a, b) || placeholder;
    const next = value.slice(0, a) + before + sel + after + value.slice(b);
    set({ content: next });
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + sel.length); });
  };
  const linePrefix = (prefix: string) => {
    const el = area.current; if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const start = value.lastIndexOf("\n", a - 1) + 1;
    const block = value.slice(start, b).split("\n").map((l, i) => (prefix === "1. " ? `${i + 1}. ` : prefix) + l).join("\n");
    set({ content: value.slice(0, start) + block + value.slice(b) });
    requestAnimationFrame(() => el.focus());
  };
  const insertImage = async (f: File) => {
    try {
      const fd = new FormData(); fd.append("file", f);
      const r = await api<{ url: string }>("admin.php?action=upload", fd);
      wrap(`\n![`, `](${r.url})\n`, "Description de l'image");
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  };

  const save = async (status?: "draft" | "published") => {
    setBusy(true); setMsg(null);
    try {
      const body = { ...post, status: status ?? post.status };
      const r = await api<{ post: Post }>("posts.php?action=save", body);
      setPost(r.post); setSaved(JSON.stringify(r.post)); setSlugTouched(true);
      const future = r.post.published_at && new Date(r.post.published_at) > new Date();
      setMsg({ ok: true, text: r.post.status === "draft" ? "Brouillon enregistré." : future ? `Article programmé pour le ${new Date(r.post.published_at!).toLocaleString("fr-FR")}.` : "Article publié et envoyé aux moteurs de recherche." });
      if (id === "new" && r.post.id) onSaved(r.post.id);
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!post.id || !window.confirm(`Supprimer définitivement « ${post.title} » ?`)) return;
    await api("posts.php?action=delete", { id: post.id }); onBack();
  };

  const isPublished = post.status === "published";
  const seoTitle = post.seo_title || (post.title ? `${post.title} | ERAICO` : "Titre de l'article | ERAICO");
  const seoDesc = post.seo_description || post.excerpt || "La description apparaîtra ici dans les résultats Google.";
  const host = typeof window !== "undefined" ? window.location.host : "eraico.cm";
  const tools: [typeof Bold, string, () => void][] = [
    [Heading2, "Intertitre (H2)", () => linePrefix("## ")], [Heading3, "Sous-titre (H3)", () => linePrefix("### ")], [Bold, "Gras", () => wrap("**")], [Italic, "Italique", () => wrap("_")],
    [List, "Liste à puces", () => linePrefix("- ")], [ListOrdered, "Liste numérotée", () => linePrefix("1. ")], [Quote, "Citation", () => linePrefix("> ")],
    [Link2, "Lien", () => wrap("[", "](https://)", "texte du lien")], [ImagePlus, "Image", () => imgInput.current?.click()], [Code, "Code", () => wrap("`")],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Btn variant="ghost" small onClick={() => { if (!dirty || window.confirm("Quitter sans enregistrer les modifications ?")) onBack(); }}><ArrowLeft size={15} /> Tous les articles</Btn>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {msg && <p className={`text-sm ${msg.ok ? "text-emerald-600" : "text-red-600"}`} role="status">{msg.text}</p>}
          {dirty && !msg && <p className="text-sm text-muted">Modifications non enregistrées</p>}
          {post.id && isPublished && <a href={`/blog/${post.slug}/`} target="_blank" rel="noopener" className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold text-ink hover:border-electric"><ExternalLink size={15} /> Voir</a>}
          {editable && (isPublished ? (
            <>
              <Btn variant="outline" busy={busy} onClick={() => save("draft")}>Repasser en brouillon</Btn>
              <Btn busy={busy} onClick={() => save("published")}>Mettre à jour</Btn>
            </>
          ) : (
            <>
              <Btn variant="outline" busy={busy} onClick={() => save("draft")}>Enregistrer le brouillon</Btn>
              <Btn busy={busy} onClick={() => save("published")}>Publier</Btn>
            </>
          ))}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card>
            <label className="sr-only" htmlFor="post-title">Titre</label>
            <textarea id="post-title" rows={2} style={{ fieldSizing: "content" } as React.CSSProperties} value={post.title} disabled={!editable} onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))} placeholder="Titre de l'article" className="w-full resize-none bg-transparent text-2xl font-bold leading-tight text-ink outline-none placeholder:text-muted/60 sm:text-3xl" />
            <div className="mt-2 flex flex-wrap items-center gap-1 text-sm text-muted">
              <span>Lien :</span><span>/blog/</span>
              <input value={post.slug} disabled={!editable} onChange={(e) => { setSlugTouched(true); set({ slug: slugify(e.target.value) || e.target.value.toLowerCase() }); }} aria-label="Adresse de l'article" className="min-w-0 flex-1 rounded-md border border-transparent bg-surface px-2 py-1 font-medium text-ink outline-none focus:border-electric" />
              <span>/</span>
            </div>
            <div className="mt-4"><Input label="Chapô (résumé affiché sous le titre et dans les listes)" textarea value={post.excerpt} disabled={!editable} onChange={(v) => set({ excerpt: v })} hint={`${post.excerpt.length} / 300 caractères`} /></div>
          </Card>

          <Card>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="flex gap-1 rounded-full bg-surface p-1">
                {(["write", "preview"] as const).map((k) => (
                  <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${tab === k ? "bg-card text-ink shadow-sm" : "text-muted"}`}>{k === "write" ? "Rédiger" : "Aperçu"}</button>
                ))}
              </div>
              {tab === "write" && editable && (
                <div className="flex flex-wrap gap-0.5" role="toolbar" aria-label="Mise en forme">
                  {tools.map(([Icon, label, fn]) => (
                    <button key={label} type="button" onClick={fn} title={label} aria-label={label} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink hover:bg-surface"><Icon size={16} /></button>
                  ))}
                  <input ref={imgInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { if (e.target.files?.[0]) insertImage(e.target.files[0]); e.target.value = ""; }} />
                </div>
              )}
            </div>
            {tab === "write" ? (
              <textarea
                ref={area} value={post.content} disabled={!editable} onChange={(e) => set({ content: e.target.value })} aria-label="Contenu de l'article (Markdown)"
                placeholder={"Rédigez votre article ici.\n\n## Un intertitre\n\nUn paragraphe avec du **gras**, un [lien](/#services) et une liste :\n\n- premier point\n- second point"}
                className="min-h-[520px] w-full resize-y rounded-xl border border-line bg-page p-4 font-mono text-[14px] leading-relaxed text-ink outline-none focus:border-electric"
              />
            ) : (
              <div className="admin-prose min-h-[520px] rounded-xl border border-line bg-page p-6" dangerouslySetInnerHTML={{ __html: preview || "<p>Chargement de l'aperçu…</p>" }} />
            )}
            <p className="mt-2 text-xs text-muted">Mise en forme Markdown : <code>## Intertitre</code>, <code>**gras**</code>, <code>[texte](lien)</code>, <code>- liste</code>, <code>| tableau |</code>. Le HTML brut est ignoré par sécurité.</p>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Publication">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm"><span className="text-muted">Statut</span><Badge tone={isPublished ? (post.published_at && new Date(post.published_at) > new Date() ? "amber" : "green") : "neutral"}>{isPublished ? (post.published_at && new Date(post.published_at) > new Date() ? "Programmé" : "Publié") : "Brouillon"}</Badge></div>
              <Input label="Date de publication (dans le futur = programmé)" type="datetime-local" value={toLocalInput(post.published_at)} disabled={!editable} onChange={(v) => set({ published_at: v ? new Date(v).toISOString() : null })} hint="Vide = maintenant, au moment de publier." />
              <Select label="Langue de l'article" value={post.lang} onChange={(v) => set({ lang: v })} options={[{ value: "fr", label: "Français" }, { value: "en", label: "English" }]} />
              <div>
                <Input label="Auteur" value={post.author} disabled={!editable} onChange={(v) => set({ author: v })} />
                <div className="mt-1.5 flex flex-wrap gap-1">{AUTHORS.map((a) => <button key={a} type="button" disabled={!editable} onClick={() => set({ author: a })} className={`rounded-full border px-2.5 py-1 text-[11px] ${post.author === a ? "border-electric text-accent" : "border-line text-muted hover:text-ink"}`}>{a}</button>)}</div>
              </div>
              <div>
                <Input label="Catégorie" value={post.category} disabled={!editable} onChange={(v) => set({ category: v })} placeholder="Énergie, Intelligence artificielle…" />
                {cats.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1">{cats.map((c) => <button key={c} type="button" disabled={!editable} onClick={() => set({ category: c })} className={`rounded-full border px-2.5 py-1 text-[11px] ${post.category === c ? "border-electric text-accent" : "border-line text-muted hover:text-ink"}`}>{c}</button>)}</div>}
              </div>
              <Input label="Mots-clés (séparés par des virgules)" value={post.tags} disabled={!editable} onChange={(v) => set({ tags: v })} placeholder="solaire, Cameroun, IA" />
              <Toggle label="Mettre à la une" hint="Affiché en grand en tête du blog." checked={!!post.featured} disabled={!editable} onChange={(v) => set({ featured: v ? 1 : 0 })} />
            </div>
          </Card>

          <Card title="Image de couverture">
            <div className="space-y-3">
              <ImageField label="Image (format paysage 16:9 conseillé, 1600 × 900 px)" value={post.cover} disabled={!editable} onChange={(v) => set({ cover: v })} />
              <Input label="Texte alternatif (décrit l'image pour Google et l'accessibilité)" value={post.cover_alt} disabled={!editable} onChange={(v) => set({ cover_alt: v })} />
            </div>
          </Card>

          <Card title={<span className="flex items-center gap-2">Référencement <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${score >= 80 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : score >= 50 ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"}`}>{score} / 100</span></span>}>
            <div className="space-y-4">
              <Input label="Mot-clé principal" value={post.focus_kw} disabled={!editable} onChange={(v) => set({ focus_kw: v })} placeholder="ex. énergie solaire Cameroun" />
              <Input label="Titre SEO (vide = titre de l'article)" value={post.seo_title} disabled={!editable} onChange={(v) => set({ seo_title: v })} hint={`${seoTitle.length} / 60 caractères conseillés`} />
              <Input label="Méta-description (vide = chapô)" textarea value={post.seo_description} disabled={!editable} onChange={(v) => set({ seo_description: v })} hint={`${seoDesc.length} / 160 caractères conseillés`} />
              <div className="rounded-xl border border-line bg-white p-4 dark:bg-[#0b1324]" aria-label="Aperçu dans Google">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Aperçu Google</p>
                <p className="mt-2 truncate text-xs text-[#4d5156] dark:text-[#bdc1c6]">{host} › blog › {post.slug || "adresse"}</p>
                <p className="mt-0.5 line-clamp-1 text-lg leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{seoTitle.length > 62 ? seoTitle.slice(0, 60) + "…" : seoTitle}</p>
                <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#4d5156] dark:text-[#bdc1c6]">{seoDesc.length > 160 ? seoDesc.slice(0, 158) + "…" : seoDesc}</p>
              </div>
              <ul className="space-y-1.5 text-sm">
                {checks.map((c) => (
                  <li key={c.label} className="flex gap-2" title={c.tip}>
                    {c.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-label="Validé" /> : <Circle size={16} className="mt-0.5 shrink-0 text-muted" aria-label="À faire" />}
                    <span className={c.ok ? "text-ink" : "text-muted"}>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          {editable && post.id && <Btn variant="danger" onClick={remove}><Trash2 size={15} /> Supprimer l'article</Btn>}
        </div>
      </div>
    </div>
  );
}
