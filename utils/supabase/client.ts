import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Supabase client for use in Client Components (browser).
 *
 * Reads the public env vars. These are safe to expose to the browser — all
 * data access is guarded by Row Level Security policies in the database.
 *
 * Typed as `SupabaseClient<Database>` so query results are correctly typed
 * regardless of `@supabase/ssr`'s internal client generics.
 */
export function createClient(): SupabaseClient<Database> {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  ) as unknown as SupabaseClient<Database>;
}
