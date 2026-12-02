import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(
    url &&
      anonKey &&
      /^https?:\/\//.test(url) &&
      !url.includes("your-project-ref")
  );
}

/**
 * Returns a Supabase browser client when configured, or `null` when running
 * without storage credentials so SSR/static builds never crash.
 */
export function createClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey || !/^https?:\/\//.test(url)) {
    return null;
  }

  return createBrowserClient(url, anonKey);
}

export function requireBrowserClient(): SupabaseClient {
  const client = createClient();
  if (!client) {
    throw new Error(
      "Supabase storage is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return client;
}
