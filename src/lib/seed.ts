import type { Project, SiteSettings } from "./types";

// Fallback content, mirrored from supabase/migrations/0001_init.sql. Used when
// Supabase environment variables are not set, so the site renders in local dev
// and in preview builds before the database is connected.
export const seedProjects: Project[] = [
  {
    id: "seed-aric",
    slug: "aric",
    title: "aric",
    bg_color: "#ffd82c",
    accent_color: "#fff6cb",
    lines: ["design director", "/google", "/powerschool", "/at&t", "/bigtomorrow", "/frogdesign", "/kbp"],
    link_label: "contact",
    link_url: "contact",
    sort_order: 0,
    published: true,
  },
  {
    id: "seed-magpie",
    slug: "magpie",
    title: "magpie",
    bg_color: "#ffec99",
    accent_color: "#ffd000",
    lines: ["aide de memoir", "media junk drawer", "scratchpad"],
    link_label: "visit",
    link_url: "",
    sort_order: 1,
    published: true,
  },
  {
    id: "seed-storypie",
    slug: "storypie",
    title: "storypie",
    bg_color: "#fe8f63",
    accent_color: "#ffdada",
    lines: ["playground", "tale teller", "keepsake", "lore"],
    link_label: "visit",
    link_url: "",
    sort_order: 2,
    published: true,
  },
  {
    id: "seed-youshouldownart",
    slug: "youshouldownart",
    title: "youshouldownart",
    bg_color: "#ffa32c",
    accent_color: "#ffd7a2",
    lines: [],
    link_label: "visit",
    link_url: "",
    sort_order: 3,
    published: true,
  },
];

export const seedSettings: SiteSettings = {
  site_title: "aric cheston",
  contact_email: "",
  contact_links: [],
};
