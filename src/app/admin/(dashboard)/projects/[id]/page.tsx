import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/admin/ProjectForm";
import { requireAdmin } from "@/lib/auth";
import type { Project } from "@/lib/types";

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("projects")
    .select("id, slug, title, bg_color, accent_color, lines, link_label, link_url, sort_order, published")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const project = data as Project;
  return (
    <>
      <h1 className="font-slab mb-6 text-3xl">edit {project.title}</h1>
      <ProjectForm project={project} />
    </>
  );
}
