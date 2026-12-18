"use client";

import { deleteProject } from "@/app/admin/actions";
import { Button } from "./ui";

export function DeleteButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteProject}
      onSubmit={(e) => {
        if (!confirm(`Delete “${title}”? This cannot be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="danger">
        Delete
      </Button>
    </form>
  );
}
