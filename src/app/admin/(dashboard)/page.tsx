import Link from "next/link";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { requireAdmin } from "@/lib/auth";
import type { Project } from "@/lib/types";

export default async function AdminProjectsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("projects")
    .select("id, slug, title, bg_color, accent_color, lines, link_label, link_url, sort_order, published")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  const projects = (data ?? []) as Project[];

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-slab text-3xl">projects</h1>
        <Link href="/admin/projects/new" className="rounded-md bg-black px-4 py-2 font-semibold text-white hover:bg-black/80">
          New project
        </Link>
      </div>
      {projects.length === 0 ? (
        <p className="text-black/60">No projects yet.</p>
      ) : (
        <ul className="divide-y divide-black/10 rounded-xl bg-white shadow-sm">
          {projects.map((p) => (
            <li key={p.id} className="flex items-center gap-4 px-4 py-3">
              <span
                className="font-slab flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md text-xl"
                style={{ backgroundColor: p.bg_color, color: p.accent_color }}
                aria-hidden="true"
              >
                {p.title.slice(0, 1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-semibold">{p.title}</p>
                <p className="truncate text-sm text-black/60">
                  /{p.slug} · order {p.sort_order}
                  {!p.published && " · draft"}
                </p>
              </div>
              <Link href={`/admin/projects/${p.id}`} className="rounded-md px-3 py-2 font-semibold hover:bg-black/10">
                Edit
              </Link>
              <DeleteButton id={p.id} title={p.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
