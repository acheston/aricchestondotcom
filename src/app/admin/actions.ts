"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_TAG } from "@/lib/content";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ContactLink, ProjectInput } from "@/lib/types";

export type ActionState = { error?: string } | undefined;

const HEX = /^#[0-9a-f]{6}$/i;

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Supabase is not configured." };
  const { error } = await supabase.auth.signInWithPassword({
    email: text(formData, "email"),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return { error: "Wrong email or password." };
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}

function parseProject(formData: FormData): { value?: ProjectInput; error?: string } {
  const title = text(formData, "title");
  const slug = slugify(text(formData, "slug") || title);
  const bg_color = text(formData, "bg_color").toLowerCase();
  const accent_color = text(formData, "accent_color").toLowerCase();
  if (!title) return { error: "Title is required." };
  if (!slug) return { error: "Slug is required." };
  if (["admin", "api", "_next"].includes(slug)) return { error: "That slug is reserved." };
  if (!HEX.test(bg_color) || !HEX.test(accent_color)) return { error: "Colors must be 6-digit hex values like #ffd82c." };
  const lines = text(formData, "lines")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const sort_order = Number.parseInt(text(formData, "sort_order") || "0", 10);
  return {
    value: {
      title,
      slug,
      bg_color,
      accent_color,
      lines,
      link_label: text(formData, "link_label"),
      link_url: text(formData, "link_url"),
      sort_order: Number.isFinite(sort_order) ? sort_order : 0,
      published: formData.get("published") === "on",
    },
  };
}

export async function saveProject(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const parsed = parseProject(formData);
  if (!parsed.value) return { error: parsed.error };

  const query = id
    ? supabase.from("projects").update(parsed.value).eq("id", id)
    : supabase.from("projects").insert(parsed.value);
  const { error } = await query;
  if (error) {
    if (error.code === "23505") return { error: "Another project already uses that slug." };
    return { error: error.message };
  }
  updateTag(CONTENT_TAG);
  redirect("/admin");
}

export async function deleteProject(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw new Error(error.message);
  updateTag(CONTENT_TAG);
  redirect("/admin");
}

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const contact_links: ContactLink[] = text(formData, "contact_links")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split("|");
      return { label: label.trim(), url: rest.join("|").trim() };
    })
    .filter((l) => l.label && l.url);

  const { error } = await supabase.from("site_settings").upsert({
    id: 1,
    site_title: text(formData, "site_title"),
    contact_email: text(formData, "contact_email"),
    contact_links,
  });
  if (error) return { error: error.message };
  updateTag(CONTENT_TAG);
  return { error: undefined };
}
