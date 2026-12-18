import { ProjectForm } from "@/components/admin/ProjectForm";
import { requireAdmin } from "@/lib/auth";

export default async function NewProjectPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="font-slab mb-6 text-3xl">new project</h1>
      <ProjectForm />
    </>
  );
}
