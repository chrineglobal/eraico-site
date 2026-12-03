"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Bot, Building, Building2, Check, CheckCircle2, HeartHandshake, Landmark, Loader2, Mail, Pencil, Rocket, Send, User, X,
  type LucideIcon,
} from "lucide-react";
import { track, useTranslation } from "@/lib/i18n/LanguageProvider";
import { SERVICE_GROUPS, groupOf, type ServiceId } from "@/lib/i18n/quote";
import { PillarGlyph } from "@/components/ui/PillarIcons";
import { lockScroll } from "@/components/ui/SmoothScroll";
import { useReduced } from "@/lib/useReduced";

type Profile = "individual" | "startup" | "sme" | "large" | "public" | "ngo";
export interface QuotePrefill {
  services?: ServiceId[];
  profile?: Profile;
}

type Idx = number | null;
interface Answers {
  profile: Profile | null;
  services: ServiceId[];
  energySite: Idx; energyBill: Idx; energyGoal: Idx;
  webExisting: Idx; webPages: Idx; webFeatures: number[];
  mobilePlatforms: Idx; mobileFeatures: number[];
  swModules: number[]; swUsers: Idx;
  techProcess: string;
  description: string;
  company: string; sector: Idx; size: Idx; city: string; website: string;
  budget: Idx; timeline: Idx; role: Idx; source: Idx;
  name: string; jobTitle: string; email: string; phone: string; preferred: Idx; consent: boolean;
  hp: string; // pot de miel anti-robots
}

const EMPTY: Answers = {
  profile: null, services: [],
  energySite: null, energyBill: null, energyGoal: null,
  webExisting: null, webPages: null, webFeatures: [],
  mobilePlatforms: null, mobileFeatures: [],
  swModules: [], swUsers: null, techProcess: "", description: "",
  company: "", sector: null, size: null, city: "", website: "",
  budget: null, timeline: null, role: null, source: null,
  name: "", jobTitle: "", email: "", phone: "", preferred: null, consent: false, hp: "",
};

const DRAFT_KEY = "eraico-quote-draft";
const STEPS = 7;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s().-]{8,}$/;

const PROFILE_ICONS: Record<Profile, LucideIcon> = {
  individual: User, startup: Rocket, sme: Building, large: Building2, public: Landmark, ngo: HeartHandshake,
};

/* ---------- Petits composants de saisie ---------- */

function Chip({ selected, onClick, children, multi }: { selected: boolean; onClick: () => void; children: ReactNode; multi?: boolean }) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 px-4 text-left text-sm font-semibold transition-all duration-200 active:scale-[0.97] ${
        selected ? "border-electric bg-electric text-white shadow-[0_8px_20px_rgba(8,102,217,0.3)]" : "border-line bg-card text-ink hover:border-electric"
      }`}
    >
      {selected && <Check size={15} strokeWidth={3} aria-hidden="true" />}
      {children}
    </button>
  );
}

function ChoiceGroup({ label, options, value, onChange, error }: { label: string; options: string[]; value: Idx; onChange: (i: number) => void; error?: string }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold text-ink">{label}</legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <Chip key={o} selected={value === i} onClick={() => onChange(i)}>{o}</Chip>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </fieldset>
  );
}

function MultiGroup({ label, options, values, onToggle }: { label: string; options: string[]; values: number[]; onToggle: (i: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <Chip key={o} multi selected={values.includes(i)} onClick={() => onToggle(i)}>{o}</Chip>
        ))}
      </div>
    </fieldset>
  );
}

function Field({ id, label, error, optional, children }: { id: string; label: string; error?: string; optional?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-ink">
        {label} {optional && <span className="font-normal text-muted">({optional})</span>}
      </label>
      {children}
      {error && <p id={`${id}-err`} className="mt-1.5 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

const inputCls = (err?: string) =>
  `w-full rounded-xl border-2 bg-card px-4 py-3 text-ink placeholder:text-muted/70 outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/15 ${err ? "border-red-500" : "border-line"}`;

/* ---------- Assistant ---------- */

export function QuoteWizard({ prefill, onClose }: { prefill?: QuotePrefill; onClose: () => void }) {
  const { locale, q, settings } = useTranslation();
  const formCfg = settings.form;
  const reduce = useReduced();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [a, setA] = useState<Answers>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [restored, setRestored] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "fallback">("idle");
  const [ref, setRef] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Brouillon : reprise automatique + pré-remplissage
  useEffect(() => {
    let base = EMPTY;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as { a: Answers; step: number };
        base = { ...EMPTY, ...d.a, hp: "" };
        if (d.step > 0) {
          setStep(Math.min(d.step, STEPS - 1));
          setRestored(true);
        }
      }
    } catch { /* ignore */ }
    if (prefill?.profile) base = { ...base, profile: prefill.profile };
    if (prefill?.services?.length) base = { ...base, services: Array.from(new Set([...base.services, ...prefill.services])) };
    setA(base);
  }, [prefill]);

  useEffect(() => {
    if (status !== "idle") return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ a, step })); } catch { /* ignore */ }
  }, [a, step, status]);

  // Accessibilité : focus, Échap, défilement bloqué
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    document.body.style.overflow = "hidden";
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [onClose]);

  useEffect(() => { bodyRef.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); }, [step, reduce]);

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    setA((s) => ({ ...s, [k]: v }));
    setErrors((e) => { const n = { ...e }; delete n[k as string]; return n; });
  };
  const toggleIn = (k: "webFeatures" | "mobileFeatures" | "swModules", i: number) =>
    set(k, a[k].includes(i) ? a[k].filter((x) => x !== i) : [...a[k], i]);
  const toggleService = (id: ServiceId) =>
    set("services", a.services.includes(id) ? a.services.filter((x) => x !== id) : [...a.services, id]);

  const has = (...ids: ServiceId[]) => ids.some((id) => a.services.includes(id));
  const groups = useMemo(() => new Set(a.services.map(groupOf)), [a.services]);
  const isIndividual = a.profile === "individual";

  const validate = useCallback((s: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (s === 0 && !a.profile) e.profile = q.required;
    if (s === 1 && a.services.length === 0) e.services = q.needs.error;
    if (s === 2 && a.description.trim().length < 20) e.description = q.details.descriptionError;
    if (!enabled(s)) return e;
    if (s === 3) {
      if (!isIndividual && a.company.trim().length < 2) e.company = q.org.companyError;
      if (a.city.trim().length < 2) e.city = q.org.cityError;
    }
    if (s === 4) {
      if (a.budget === null) e.budget = q.budget.budgetError;
      if (a.timeline === null) e.timeline = q.budget.timelineError;
    }
    if (s === 5) {
      if (a.name.trim().length < 3) e.name = q.contact.nameError;
      if (!EMAIL_RE.test(a.email.trim())) e.email = q.contact.emailError;
      if ((formCfg.requirePhone || a.phone.trim()) && !PHONE_RE.test(a.phone.trim())) e.phone = q.contact.phoneError;
      if (!a.consent) e.consent = q.contact.consentError;
    }
    return e;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, q, isIndividual, formCfg]);

  // Étapes désactivables depuis le tableau de bord (organisation = 3, budget = 4)
  const enabled = (s: number) => !((s === 3 && !formCfg.steps.org) || (s === 4 && !formCfg.steps.budget));
  const go = (to: number) => {
    const forward = to > step;
    while (!enabled(to)) to += forward ? 1 : -1;
    setDir(forward ? 1 : -1);
    setStep(to);
    setRestored(false);
    if (forward && status === "idle") track("quote_step", String(to));
  };
  const next = () => {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (step < STEPS - 1) go(step + 1);
  };
  const jumpTo = (s: number) => {
    // Interdit de sauter une étape invalide en avant
    for (let i = 0; i < s; i++) if (Object.keys(validate(i)).length) return go(i);
    go(s);
  };

  /* ---------- Récapitulatif lisible ---------- */
  const pick = (opts: string[], i: Idx) => (i === null ? "—" : opts[i]);
  const picks = (opts: string[], is: number[]) => (is.length ? is.map((i) => opts[i]).join(", ") : "—");
  const summary = useMemo(() => {
    const d = q.details;
    const sections: { step: number; title: string; rows: [string, string][] }[] = [
      { step: 0, title: q.steps[0], rows: [[q.steps[0], a.profile ? q.profile.options[a.profile] : "—"]] },
      { step: 1, title: q.steps[1], rows: [[q.steps[1], a.services.map((s) => q.needs.items[s]).join(", ") || "—"]] },
    ];
    const det: [string, string][] = [];
    if (groups.has("energy")) det.push([d.energy.site, pick(d.energy.siteOptions, a.energySite)], [d.energy.bill, pick(d.energy.billOptions, a.energyBill)], [d.energy.goal, pick(d.energy.goalOptions, a.energyGoal)]);
    if (has("website", "ecommerce")) det.push([d.web.existing, pick(d.web.existingOptions, a.webExisting)], [d.web.pages, pick(d.web.pagesOptions, a.webPages)], [d.web.features, picks(d.web.featuresOptions, a.webFeatures)]);
    if (has("mobile")) det.push([d.mobile.platforms, pick(d.mobile.platformsOptions, a.mobilePlatforms)], [d.mobile.features, picks(d.mobile.featuresOptions, a.mobileFeatures)]);
    if (has("saas")) det.push([d.software.modules, picks(d.software.modulesOptions, a.swModules)], [d.software.users, pick(d.software.usersOptions, a.swUsers)]);
    if (groups.has("robotics") || groups.has("ai") || has("task_automation")) det.push([d.tech.process, a.techProcess || "—"]);
    det.push([d.description, a.description]);
    sections.push({ step: 2, title: q.steps[2], rows: det });
    if (formCfg.steps.org) sections.push({
      step: 3, title: q.steps[3],
      rows: [
        ...(!isIndividual ? ([[q.org.company, a.company], [q.org.sector, pick(q.org.sectorOptions, a.sector)], [q.org.size, pick(q.org.sizeOptions, a.size)]] as [string, string][]) : []),
        [q.org.city, a.city], [q.org.website, a.website || "—"],
      ],
    });
    if (formCfg.steps.budget) sections.push({
      step: 4, title: q.steps[4],
      rows: [[q.budget.budget, pick(q.budget.budgetOptions, a.budget)], [q.budget.timeline, pick(q.budget.timelineOptions, a.timeline)], [q.budget.role, pick(q.budget.roleOptions, a.role)], [q.budget.source, pick(q.budget.sourceOptions, a.source)]],
    });
    sections.push({
      step: 5, title: q.steps[5],
      rows: [[q.contact.name, a.name], [q.contact.jobTitle, a.jobTitle || "—"], [q.contact.email, a.email], [q.contact.phone, a.phone], [q.contact.preferred, pick(q.contact.preferredOptions, a.preferred)]],
    });
    return sections;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, q, groups, isIndividual]);

  const summaryText = () =>
    summary.map((s) => `■ ${s.title}\n` + s.rows.map(([k, v]) => `  ${k} : ${v}`).join("\n")).join("\n\n");

  const submit = async () => {
    for (let i = 0; i < STEPS - 1; i++) {
      const e = validate(i);
      if (Object.keys(e).length) { setErrors(e); return go(i); }
    }
    setStatus("sending");
    const reference = `ER-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setRef(reference);
    const payload = {
      ref: reference, locale, hp: a.hp,
      name: a.name, email: a.email, phone: a.phone, company: a.company,
      services: a.services.map((s) => q.needs.items[s]),
      budget: a.budget === null ? "" : q.budget.budgetOptions[a.budget],
      summary: summaryText(),
      answers: { ...a, hp: undefined },
    };
    try {
      const res = await fetch("/api/quote.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !json?.ok) throw new Error("failed");
      setStatus("done");
      track("quote_submit", a.services.join(","));
    } catch {
      openMail(reference);
      setStatus("fallback");
    }
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
  };

  const openMail = (reference = ref) => {
    const body = `${q.mailSubject} — ${reference}\n\n${summaryText()}`;
    window.location.href = `mailto:${formCfg.contactEmail}?subject=${encodeURIComponent(`${q.mailSubject} — ${reference}`)}&body=${encodeURIComponent(body)}`;
  };

  /* ---------- Contenu des étapes ---------- */
  const stepTitle = [q.profile.q, q.needs.q, q.details.q, isIndividual ? q.org.qIndividual : q.org.q, q.budget.q, q.contact.q, q.review.q][step];
  const stepHelp = [q.profile.help, q.needs.help, q.details.help, "", q.budget.help, "", q.review.help][step];

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div role="radiogroup" aria-label={q.profile.q} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(Object.keys(q.profile.options) as Profile[]).map((p, i) => {
              const Icon = PROFILE_ICONS[p];
              const sel = a.profile === p;
              return (
                <motion.button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  onClick={() => { set("profile", p); setTimeout(() => { setDir(1); setStep(1); }, reduce ? 0 : 260); }}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i }}
                  whileTap={{ scale: 0.97 }}
                  className={`flex min-h-[112px] flex-col items-start justify-between rounded-2xl border-2 p-4 text-left transition-colors ${
                    sel ? "border-electric bg-electric text-white" : "border-line bg-card text-ink hover:border-electric"
                  }`}
                >
                  <Icon size={26} aria-hidden="true" className={sel ? "text-white" : "text-accent"} />
                  <span className="text-sm font-semibold sm:text-base">{q.profile.options[p]}</span>
                </motion.button>
              );
            })}
          </div>
        );
      case 1:
        return (
          <div className="space-y-6">
            {SERVICE_GROUPS.map(({ group, items }, gi) => {
              const Glyph = group === "digital" ? null : PillarGlyph[group];
              return (
                <motion.div key={group} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * gi }}>
                  <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface text-accent">
                      {Glyph ? <Glyph size={18} /> : <Bot size={16} aria-hidden="true" />}
                    </span>
                    {q.needs.groups[group]}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {items.map((id) => (
                      <Chip key={id} multi selected={a.services.includes(id)} onClick={() => toggleService(id)}>{q.needs.items[id]}</Chip>
                    ))}
                  </div>
                </motion.div>
              );
            })}
            {errors.services && <p className="text-sm text-red-600 dark:text-red-400">{errors.services}</p>}
          </div>
        );
      case 2: {
        const d = q.details;
        const block = (title: string, children: ReactNode) => (
          <div className="space-y-5 rounded-2xl border border-line bg-surface/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{title}</p>
            {children}
          </div>
        );
        return (
          <div className="space-y-5">
            {groups.has("energy") && block(d.energy.title, <>
              <ChoiceGroup label={d.energy.site} options={d.energy.siteOptions} value={a.energySite} onChange={(i) => set("energySite", i)} />
              <ChoiceGroup label={d.energy.bill} options={d.energy.billOptions} value={a.energyBill} onChange={(i) => set("energyBill", i)} />
              <ChoiceGroup label={d.energy.goal} options={d.energy.goalOptions} value={a.energyGoal} onChange={(i) => set("energyGoal", i)} />
            </>)}
            {has("website", "ecommerce") && block(d.web.title, <>
              <ChoiceGroup label={d.web.existing} options={d.web.existingOptions} value={a.webExisting} onChange={(i) => set("webExisting", i)} />
              <ChoiceGroup label={d.web.pages} options={d.web.pagesOptions} value={a.webPages} onChange={(i) => set("webPages", i)} />
              <MultiGroup label={d.web.features} options={d.web.featuresOptions} values={a.webFeatures} onToggle={(i) => toggleIn("webFeatures", i)} />
            </>)}
            {has("mobile") && block(d.mobile.title, <>
              <ChoiceGroup label={d.mobile.platforms} options={d.mobile.platformsOptions} value={a.mobilePlatforms} onChange={(i) => set("mobilePlatforms", i)} />
              <MultiGroup label={d.mobile.features} options={d.mobile.featuresOptions} values={a.mobileFeatures} onToggle={(i) => toggleIn("mobileFeatures", i)} />
            </>)}
            {has("saas") && block(d.software.title, <>
              <MultiGroup label={d.software.modules} options={d.software.modulesOptions} values={a.swModules} onToggle={(i) => toggleIn("swModules", i)} />
              <ChoiceGroup label={d.software.users} options={d.software.usersOptions} value={a.swUsers} onChange={(i) => set("swUsers", i)} />
            </>)}
            {(groups.has("robotics") || groups.has("ai") || has("task_automation")) && block(d.tech.title,
              <Field id="q-process" label={d.tech.process} optional={q.optional}>
                <input id="q-process" value={a.techProcess} onChange={(e) => set("techProcess", e.target.value)} placeholder={d.tech.processPh} className={inputCls()} />
              </Field>,
            )}
            <Field id="q-description" label={d.description} error={errors.description}>
              <textarea id="q-description" rows={5} value={a.description} onChange={(e) => set("description", e.target.value)} placeholder={d.descriptionPh} aria-invalid={!!errors.description} className={`${inputCls(errors.description)} resize-y`} />
            </Field>
          </div>
        );
      }
      case 3:
        return (
          <div className="grid gap-5 sm:grid-cols-2">
            {!isIndividual && (
              <div className="sm:col-span-2">
                <Field id="q-company" label={q.org.company} error={errors.company}>
                  <input id="q-company" autoComplete="organization" value={a.company} onChange={(e) => set("company", e.target.value)} placeholder={q.org.companyPh} aria-invalid={!!errors.company} className={inputCls(errors.company)} />
                </Field>
              </div>
            )}
            <Field id="q-city" label={q.org.city} error={errors.city}>
              <input id="q-city" autoComplete="address-level2" value={a.city} onChange={(e) => set("city", e.target.value)} placeholder={q.org.cityPh} aria-invalid={!!errors.city} className={inputCls(errors.city)} />
            </Field>
            <Field id="q-website" label={q.org.website} optional={q.optional}>
              <input id="q-website" autoComplete="url" value={a.website} onChange={(e) => set("website", e.target.value)} placeholder={q.org.websitePh} className={inputCls()} />
            </Field>
            {!isIndividual && (
              <>
                <div className="sm:col-span-2"><ChoiceGroup label={q.org.size} options={q.org.sizeOptions} value={a.size} onChange={(i) => set("size", i)} /></div>
                <div className="sm:col-span-2"><ChoiceGroup label={q.org.sector} options={q.org.sectorOptions} value={a.sector} onChange={(i) => set("sector", i)} /></div>
              </>
            )}
          </div>
        );
      case 4:
        return (
          <div className="space-y-7">
            <ChoiceGroup label={q.budget.budget} options={q.budget.budgetOptions} value={a.budget} onChange={(i) => set("budget", i)} error={errors.budget} />
            <ChoiceGroup label={q.budget.timeline} options={q.budget.timelineOptions} value={a.timeline} onChange={(i) => set("timeline", i)} error={errors.timeline} />
            <ChoiceGroup label={q.budget.role} options={q.budget.roleOptions} value={a.role} onChange={(i) => set("role", i)} />
            <ChoiceGroup label={q.budget.source} options={q.budget.sourceOptions} value={a.source} onChange={(i) => set("source", i)} />
          </div>
        );
      case 5:
        return (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="q-name" label={q.contact.name} error={errors.name}>
              <input id="q-name" autoComplete="name" value={a.name} onChange={(e) => set("name", e.target.value)} placeholder={q.contact.namePh} aria-invalid={!!errors.name} className={inputCls(errors.name)} />
            </Field>
            <Field id="q-job" label={q.contact.jobTitle} optional={q.optional}>
              <input id="q-job" autoComplete="organization-title" value={a.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} placeholder={q.contact.jobTitlePh} className={inputCls()} />
            </Field>
            <Field id="q-email" label={q.contact.email} error={errors.email}>
              <input id="q-email" type="email" autoComplete="email" value={a.email} onChange={(e) => set("email", e.target.value)} placeholder={q.contact.emailPh} aria-invalid={!!errors.email} className={inputCls(errors.email)} />
            </Field>
            <Field id="q-phone" label={q.contact.phone} error={errors.phone}>
              <input id="q-phone" type="tel" autoComplete="tel" value={a.phone} onChange={(e) => set("phone", e.target.value)} placeholder={q.contact.phonePh} aria-invalid={!!errors.phone} className={inputCls(errors.phone)} />
            </Field>
            <div className="sm:col-span-2">
              <ChoiceGroup label={q.contact.preferred} options={q.contact.preferredOptions} value={a.preferred} onChange={(i) => set("preferred", i)} />
            </div>
            {/* Pot de miel invisible pour les robots */}
            <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={a.hp} onChange={(e) => set("hp", e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website_url" />
            <label className="flex cursor-pointer items-start gap-3 sm:col-span-2">
              <input type="checkbox" checked={a.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#0866D9]" />
              <span className="text-sm leading-relaxed text-muted">{q.contact.consent}</span>
            </label>
            {errors.consent && <p className="-mt-3 text-sm text-red-600 sm:col-span-2 dark:text-red-400">{errors.consent}</p>}
          </div>
        );
      default:
        return (
          <div className="space-y-3">
            {summary.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => go(s.step)}
                className="group block w-full rounded-2xl border border-line bg-card p-5 text-left transition-colors hover:border-electric"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{s.title}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted group-hover:text-accent">
                    <Pencil size={13} aria-hidden="true" /> {q.review.edit}
                  </span>
                </span>
                <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                  {s.rows.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-muted">{k}</dt>
                      <dd className="font-medium text-ink [overflow-wrap:anywhere]">{v}</dd>
                    </div>
                  ))}
                </dl>
              </button>
            ))}
          </div>
        );
    }
  };

  const progress = ((step + 1) / STEPS) * 100;
  const variants = {
    enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 48, filter: "blur(6px)" }),
    center: { opacity: 1, x: 0, filter: "blur(0px)" },
    exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * -48, filter: "blur(6px)" }),
  };

  return (
    <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="absolute inset-0 bg-navy/60 backdrop-blur-md" onClick={onClose} aria-hidden="true" />
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-title"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className="relative flex h-[100dvh] w-full max-w-4xl flex-col overflow-hidden bg-page shadow-2xl outline-none sm:h-[min(860px,92dvh)] sm:rounded-[2rem] lg:flex-row"
      >
        {/* Rail latéral (bureau) */}
        <aside className="relative hidden w-64 shrink-0 flex-col overflow-hidden bg-navy p-7 text-white lg:flex">
          <div className="grid-lines-dark absolute inset-0" aria-hidden="true" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-electric/40 blur-3xl" aria-hidden="true" />
          <p className="relative text-xs font-medium uppercase tracking-[0.14em] text-cyan">ERAICO</p>
          <p className="relative mt-2 text-xl font-semibold leading-snug">{q.title}</p>
          <ol className="relative mt-8 space-y-1">
            {q.steps.map((label, i) => {
              if (!enabled(i)) return null;
              const done = i < step || status !== "idle";
              const current = i === step && status === "idle";
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => status === "idle" && jumpTo(i)}
                    className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm transition-colors ${current ? "bg-white/10 font-semibold" : "text-white/70 hover:text-white"}`}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${done ? "bg-cyan text-navy" : current ? "bg-electric text-white" : "border border-white/25"}`}>
                      {done ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : i + 1}
                    </span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="relative mt-auto text-xs leading-relaxed text-white/60">{q.subtitle}</p>
        </aside>

        <div className="flex min-h-0 flex-1 flex-col">
          {/* En-tête */}
          <div className="shrink-0 border-b border-line px-5 pb-4 pt-5 sm:px-8">
            <div className="flex items-center justify-between gap-4">
              <p id="quote-title" className="text-sm font-semibold text-ink">
                <span className="lg:hidden">{q.title} · </span>
                <span className="text-muted">{status === "idle" ? q.stepOf(step + 1, STEPS) : q.done.title}</span>
              </p>
              <button type="button" onClick={onClose} aria-label={q.close} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS} aria-valuenow={step + 1}>
              <motion.div className="h-full rounded-full bg-gradient-to-r from-electric to-cyan" animate={{ width: status === "idle" ? `${progress}%` : "100%" }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
            </div>
          </div>

          {/* Corps */}
          <div ref={bodyRef} data-lenis-prevent className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 py-7 sm:px-8">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              {status === "done" || status === "fallback" ? (
                <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex min-h-full flex-col items-center justify-center py-10 text-center">
                  <motion.span initial={reduce ? false : { scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.1 }} className="relative flex h-24 w-24 items-center justify-center rounded-full bg-electric text-white">
                    {!reduce && <motion.span className="absolute inset-0 rounded-full border-2 border-cyan" initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ duration: 1.6, repeat: Infinity }} />}
                    {status === "done" ? <CheckCircle2 size={46} aria-hidden="true" /> : <Mail size={42} aria-hidden="true" />}
                  </motion.span>
                  <h2 className="mt-7 text-2xl font-semibold text-ink sm:text-3xl">{status === "done" ? q.done.title : q.done.fallbackTitle}</h2>
                  <p className="mt-3 max-w-md leading-relaxed text-muted">{status === "done" ? q.done.text : q.done.fallbackText}</p>
                  <p className="mt-6 rounded-full bg-surface px-4 py-2 text-sm text-ink">{q.done.ref} : <strong className="font-semibold">{ref}</strong></p>
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    {status === "fallback" && (
                      <button type="button" onClick={() => openMail()} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-electric px-6 font-semibold text-white hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy">
                        <Mail size={18} aria-hidden="true" /> {q.done.fallbackRetry}
                      </button>
                    )}
                    <button type="button" onClick={onClose} className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-ink px-6 font-semibold text-ink hover:bg-ink hover:text-page">
                      {q.done.close}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div key={step} custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}>
                  {restored && <p className="mb-5 rounded-xl bg-surface px-4 py-3 text-sm text-ink">{q.draftRestored}</p>}
                  <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{stepTitle}</h2>
                  {stepHelp && <p className="mt-2 text-muted">{stepHelp}</p>}
                  {errors.profile && step === 0 && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.profile}</p>}
                  <div className="mt-7">{renderStep()}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Pied : navigation */}
          {status !== "done" && status !== "fallback" && (
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-page px-5 py-4 sm:px-8">
              <button
                type="button"
                onClick={() => go(Math.max(0, step - 1))}
                disabled={step === 0}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 font-semibold text-ink transition-opacity hover:bg-surface disabled:pointer-events-none disabled:opacity-0"
              >
                <ArrowLeft size={18} aria-hidden="true" /> {q.back}
              </button>
              {step < STEPS - 1 ? (
                <button type="button" onClick={next} className="group inline-flex min-h-[48px] items-center gap-2 rounded-full bg-electric px-7 font-semibold text-white transition-colors hover:bg-navy dark:hover:bg-cyan dark:hover:text-navy">
                  {q.next} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={submit} disabled={status === "sending"} className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-electric px-7 font-semibold text-white transition-colors hover:bg-navy disabled:opacity-70 dark:hover:bg-cyan dark:hover:text-navy">
                  {status === "sending" ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" /> {q.sending}</> : <><Send size={18} aria-hidden="true" /> {q.submit}</>}
                </button>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
