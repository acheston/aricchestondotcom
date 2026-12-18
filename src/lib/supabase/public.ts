import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

// Cookie-free client for public reads. Safe to call inside "use cache" scopes.
export function createPublicClient() {
  const env = supabaseEnv();
  if (!env) return null;
  return createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
