# ariccheston.com

Personal portfolio for Aric Cheston: a grid of color tiles on the home page, one page per project, and a small admin area for editing projects and global content.

Built with Next.js (App Router, Cache Components), Tailwind CSS and Supabase (Postgres + Auth). Deploys to Vercel.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the two Supabase values, or leave empty
npm run dev
```

Without Supabase values the site renders the seed content from `src/lib/seed.ts` and the admin area shows a setup notice.

## One-time setup

1. **Create a Supabase project** (free tier is fine) at supabase.com.
2. **Run the schema.** Open the SQL editor, paste `supabase/migrations/0001_init.sql`, run it. This creates the `projects` and `site_settings` tables, row-level security and the seed content from the Figma design.
3. **Create the admin user.** Authentication → Users → Add user → email and password. Turn off public sign-ups under Authentication → Providers → Email if you only want one account.
4. **Copy the API values** from Project Settings → API: the project URL and the `anon` public key.
5. **Deploy on Vercel.** Import this repo, then add two environment variables for all environments:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
6. Point your domain at the Vercel project. The admin lives at `/admin`.

## How content flows

- Public pages read through `src/lib/content.ts`, which caches with the `content` tag and prerenders at build time.
- Admin writes in `src/app/admin/actions.ts` call `updateTag("content")`, so edits appear on the public site immediately without a redeploy.
- Row-level security lets anyone read published rows and only a signed-in user write.

## Content model

**Project**: title, slug (the URL), background color, accent color (big title and link), lines (one per line), link label, link URL, sort order, published. A link URL of `contact` opens the contact email from Settings.

**Settings**: site title, contact email, contact links (label and URL pairs).

## Fonts

- Titles: Alfa Slab One, from Google Fonts via `next/font`.
- Body: the Figma uses DIN Condensed Bold, which needs a web license. Barlow Condensed Bold stands in. To switch, load the licensed files with `next/font/local` in `src/app/layout.tsx` and keep the `--font-barlow-condensed` variable name.

## Interaction

The whole site is one screen (`src/components/Sections.tsx`). Sections fill the viewport in an equal grid of up to three columns (one on phones), wrapping to new rows as projects are added, with titles centered and clipped. Hovering or clicking a section opens it: a fixed full-screen panel in that section's color is revealed with an animated `clip-path`. The cell's rectangle scales uniformly about its own center and the viewport edges clamp it, so a corner cell grows from its corner, a full-height column grows sideways and a surrounded cell grows in every direction. The grid tracks behind it are driven by the same value, so neighboring cells are squeezed toward the viewport edges in step with the reveal and nothing static shows beside the growing panel (set `motion.squeezeNeighbors` to `false` to keep the grid still). Set `motion.growth` to `"edges"` for the per-edge wipe instead. The title travels from the cell's center to the left edge and the lines rise in one by one. Closing runs the same reveal in reverse. Clicking the title pins the section and writes its slug to the URL, so `/magpie` is a shareable deep link that loads expanded. Clicking the pinned title, pressing Escape, or moving the mouse out of the window closes it. On phones the sections stack vertically and open on tap.

All timings, easing and behaviour switches are in the `motion` object at the top of that file.

## Layout notes

The Figma frame is 1440 × 1024. Type sizes scale with viewport width (`--title-size`, `--body-size` in `src/app/globals.css`). Below 768px the grid collapses to one column. Blank grid cells take the color of the tile above them.
