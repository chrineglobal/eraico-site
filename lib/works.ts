import { translations } from "./i18n/translations";

export type MockKind = "dashboard" | "mobile" | "market" | "website";
export interface Work {
  id: string;
  name: string;
  category: { fr: string; en: string };
  text: { fr: string; en: string };
  tags: string[];
  url: string;
  image: string;
  status: "live" | "progress";
  mock: MockKind;
  hidden?: boolean;
}

const MOCKS: MockKind[] = ["dashboard", "mobile", "market", "website"];

/** Réalisations par défaut (tant qu'aucune liste n'a été publiée depuis le tableau de bord). */
export function defaultWorks(): Work[] {
  const fr = translations.fr.work.items;
  const en = translations.en.work.items;
  return fr.map((p, i) => ({
    id: p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name: p.name,
    category: { fr: p.category, en: en[i]?.category ?? p.category },
    text: { fr: p.text, en: en[i]?.text ?? p.text },
    tags: [...p.tags],
    url: p.url,
    image: "",
    status: p.status === "live" ? "live" : "progress",
    mock: MOCKS[i % MOCKS.length],
  }));
}
