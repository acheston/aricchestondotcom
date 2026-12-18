-- Schema for aricchestondotcom. Run in the Supabase SQL editor or with `supabase db push`.

create extension if not exists "pgcrypto";

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  bg_color text not null default '#ffec99',
  accent_color text not null default '#ffd000',
  lines text[] not null default '{}',
  link_label text not null default '',
  link_url text not null default '',
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  site_title text not null default '',
  contact_email text not null default '',
  contact_links jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- Row level security: anyone can read published content, only a signed-in admin can write.
alter table public.projects enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "public read published projects" on public.projects;
create policy "public read published projects" on public.projects
  for select using (published or auth.role() = 'authenticated');

drop policy if exists "admin write projects" on public.projects;
create policy "admin write projects" on public.projects
  for all to authenticated using (true) with check (true);

drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings
  for select using (true);

drop policy if exists "admin write settings" on public.site_settings;
create policy "admin write settings" on public.site_settings
  for all to authenticated using (true) with check (true);

-- Seed content taken from the Figma design.
insert into public.site_settings (id, site_title, contact_email, contact_links)
values (1, 'aric cheston', '', '[]')
on conflict (id) do nothing;

insert into public.projects (slug, title, bg_color, accent_color, lines, link_label, link_url, sort_order) values
  ('aric', 'aric', '#ffd82c', '#fff6cb',
    array['design director', '/google', '/powerschool', '/at&t', '/bigtomorrow', '/frogdesign', '/kbp'],
    'contact', 'contact', 0),
  ('magpie', 'magpie', '#ffec99', '#ffd000',
    array['aide de memoir', 'media junk drawer', 'scratchpad'],
    'visit', '', 1),
  ('storypie', 'storypie', '#fe8f63', '#ffdada',
    array['playground', 'tale teller', 'keepsake', 'lore'],
    'visit', '', 2),
  ('youshouldownart', 'youshouldownart', '#ffa32c', '#ffd7a2',
    array[]::text[], 'visit', '', 3)
on conflict (slug) do nothing;
