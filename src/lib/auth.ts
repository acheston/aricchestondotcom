import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "./supabase/server";

// Returns an authenticated Supabase client for admin reads and writes, or
// redirects to the login page. Call at request time only.
export async function requireAdmin() {
  const supabase = await createServerSupabase();
  if (!supabase) redirect("/admin/login");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  return { supabase, user };
}
