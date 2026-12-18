import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { seedSettings } from "@/lib/seed";
import type { SiteSettings } from "@/lib/types";

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("site_settings")
    .select("site_title, contact_email, contact_links")
    .eq("id", 1)
    .maybeSingle();
  const settings = (data as SiteSettings | null) ?? seedSettings;
  return (
    <>
      <h1 className="font-slab mb-6 text-3xl">settings</h1>
      <SettingsForm settings={settings} />
    </>
  );
}
