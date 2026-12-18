"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProject } from "@/app/admin/actions";
import type { Project } from "@/lib/types";
import { Button, ErrorNote, Field, inputClass } from "./ui";

export function ProjectForm({ project }: { project?: Project }) {
  const [state, action, pending] = useActionState(saveProject.bind(null, project?.id ?? null), undefined);
  const [bg, setBg] = useState(project?.bg_color ?? "#ffec99");
  const [accent, setAccent] = useState(project?.accent_color ?? "#ffd000");
  const [title, setTitle] = useState(project?.title ?? "");

  return (
    <form action={action} className="grid gap-6 md:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <Field label="Title">
          <input
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Slug" hint="Becomes the URL, e.g. /magpie. Leave blank to derive it from the title.">
          <input name="slug" defaultValue={project?.slug ?? ""} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Background color">
            <ColorInput name="bg_color" value={bg} onChange={setBg} />
          </Field>
          <Field label="Accent color" hint="Used for the big title and the link.">
            <ColorInput name="accent_color" value={accent} onChange={setAccent} />
          </Field>
        </div>
        <Field label="Lines" hint="One per line. Shown in the list under the title.">
          <textarea name="lines" rows={6} defaultValue={project?.lines.join("\n") ?? ""} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Link label">
            <input name="link_label" defaultValue={project?.link_label ?? "visit"} className={inputClass} />
          </Field>
          <Field label="Link URL" hint="Type “contact” to link to the contact email from Settings.">
            <input name="link_url" defaultValue={project?.link_url ?? ""} className={inputClass} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Sort order" hint="Lower numbers come first.">
            <input name="sort_order" type="number" defaultValue={project?.sort_order ?? 0} className={inputClass} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-base font-semibold">
            <input name="published" type="checkbox" defaultChecked={project?.published ?? true} className="size-4" />
            Published
          </label>
        </div>
        <ErrorNote message={state?.error} />
        <div className="flex gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
          <Link href="/admin" className="rounded-md px-4 py-2 font-semibold hover:bg-black/10">
            Cancel
          </Link>
        </div>
      </div>
      <aside>
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-black/70">Preview</p>
        <div className="flex aspect-[480/512] items-start overflow-hidden rounded-lg" style={{ backgroundColor: bg }}>
          <span
            className="font-slab mt-[22%] w-full text-center text-[64px] leading-none whitespace-nowrap"
            style={{ color: accent }}
          >
            {title || "title"}
          </span>
        </div>
      </aside>
    </form>
  );
}

function ColorInput({ name, value, onChange }: { name: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-2">
      <input
        type="color"
        aria-label={`${name} picker`}
        value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-12 cursor-pointer rounded-md border border-black/15 bg-white p-1"
      />
      <input
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        pattern="^#[0-9a-fA-F]{6}$"
        required
        className={inputClass}
      />
    </div>
  );
}
