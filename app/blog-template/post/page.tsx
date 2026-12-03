import type { Metadata } from "next";
import { BlogShell } from "@/components/blog/BlogShell";

// Gabarit : servi uniquement via /blog/{article}/ (PHP remplace titre, balises SEO et contenu).
export const metadata: Metadata = { title: "Article — ERAICO" };

export default function BlogPostTemplate() {
  return <BlogShell kind="post" />;
}
