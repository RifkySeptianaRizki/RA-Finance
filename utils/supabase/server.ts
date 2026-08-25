import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Supabase client for use in Server Components, Server Actions and Route
 * Handlers. It reads/writes the auth session from the request cookies.
 *
 * Note: writing cookies from a Server Component is not allowed by Next.js, so
 * the `setAll` call is wrapped in try/catch. Session refresh is handled by the
 * middleware (see `middleware.ts`), so this is safe to ignore there.
 *
 * The return type is annotated as `SupabaseClient<Database>` so query results
 * are correctly typed. `@supabase/ssr` re-exports its own client generics,
 * which don't line up 1:1 with newer `@supabase/supabase-js` releases, so we
 * normalise the type here (the runtime object is a genuine Supabase client).
 */
export function createClient(): SupabaseClient<Database> {
  const cookieStore = cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options: CookieOptions }[],
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — safe to ignore because the
            // middleware refreshes the session cookie on every request.
          }
        },
      },
    },
  ) as unknown as SupabaseClient<Database>;
}
