import type { Metadata } from "next";
import { BlogShell } from "@/components/blog/BlogShell";

// Gabarit : servi uniquement via /blog/ (PHP remplace titre, balises SEO et contenu).
export const metadata: Metadata = { title: "Blog — ERAICO" };

export default function BlogIndexTemplate() {
  return <BlogShell kind="index" />;
}
