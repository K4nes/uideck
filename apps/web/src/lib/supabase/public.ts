import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabasePublicEnv } from "./env";

/**
 * Stateless anon client for public, cookie-free reads (e.g. SECURITY DEFINER RPCs).
 * It never reads cookies or loads an auth session, so it is safe during prerender.
 */
export function createSupabasePublicClient() {
  const { url, anonKey } = getSupabasePublicEnv();

  return createClient<Database>(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
      skipAutoInitialize: true,
    },
  });
}
