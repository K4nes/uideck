import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseAdminEnv } from "./env";

/**
 * Server-only service-role client (bypasses RLS).
 * Use ONLY for scoped extension bearer-token verification and background enrichment jobs.
 */
export function createSupabaseAdminClient() {
  const { url, serviceRoleKey } = getSupabaseAdminEnv();

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
