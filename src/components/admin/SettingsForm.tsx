"use client";

import { useActionState } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { SiteSettings } from "@/lib/types";
import { Button, ErrorNote, Field, inputClass } from "./ui";

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  const saved = state !== undefined && !state.error;
  return (
    <form action={action} className="max-w-xl space-y-4">
      <Field label="Site title" hint="Used in the browser tab.">
        <input name="site_title" defaultValue={settings.site_title} className={inputClass} />
      </Field>
      <Field label="Contact email" hint="Project links set to “contact” open this address.">
        <input name="contact_email" type="email" defaultValue={settings.contact_email} className={inputClass} />
      </Field>
      <Field label="Contact links" hint="One per line as “label | url”, e.g. “instagram | https://instagram.com/you”.">
        <textarea
          name="contact_links"
          rows={5}
          defaultValue={settings.contact_links.map((l) => `${l.label} | ${l.url}`).join("\n")}
          className={inputClass}
        />
      </Field>
      <ErrorNote message={state?.error} />
      {saved && <p className="text-green-800">Saved.</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
