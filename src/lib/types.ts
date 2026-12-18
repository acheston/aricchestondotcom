export type Project = {
  id: string;
  slug: string;
  title: string;
  bg_color: string;
  accent_color: string;
  lines: string[];
  link_label: string;
  link_url: string;
  sort_order: number;
  published: boolean;
};

export type ContactLink = { label: string; url: string };

export type SiteSettings = {
  site_title: string;
  contact_email: string;
  contact_links: ContactLink[];
};

export type ProjectInput = Omit<Project, "id">;
