import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { seedProjects, seedSettings } from "./seed";
import type { Project, SiteSettings } from "./types";

export const CONTENT_TAG = "content";

export async function getPublishedProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CONTENT_TAG);

  const supabase = createPublicClient();
  if (!supabase) return seedProjects;
  const { data, error } = await supabase
    .from("projects")
    .select("id, slug, title, bg_color, accent_color, lines, link_label, link_url, sort_order, published")
    .eq("published", true)
    .order("sort_order", { ascending: true });
  if (error) throw describe("projects", error);
  return data as Project[];
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const projects = await getPublishedProjects();
  return projects.find((p) => p.slug === slug) ?? null;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(CONTENT_TAG);

  const supabase = createPublicClient();
  if (!supabase) return seedSettings;
  const { data, error } = await supabase
    .from("site_settings")
    .select("site_title, contact_email, contact_links")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw describe("site_settings", error);
  return (data as SiteSettings | null) ?? seedSettings;
}

function describe(table: string, error: { code?: string; message: string }) {
  if (error.code === "PGRST205") {
    return new Error(
      `Supabase table "${table}" does not exist yet. Run supabase/migrations/0001_init.sql in the Supabase SQL editor, then redeploy.`,
    );
  }
  return new Error(`Could not load ${table}: ${error.message}`);
}

// A project link of "contact" resolves to the contact email from site settings.
export function resolveLink(url: string, settings: SiteSettings): string | null {
  if (!url) return null;
  if (url === "contact") return settings.contact_email ? `mailto:${settings.contact_email}` : null;
  return url;
}
