import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

const SUPABASE_URL = (typeof process !== "undefined" && process.env.NEXT_PUBLIC_SUPABASE_URL) || "";

const SUPABASE_PUBLISHABLE_KEY =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) || "";

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  // Fail fast to surface misconfiguration early
  throw new Error("Supabase URL/anon key não configurados. Verifique seu .env.");
}

/**
 * Client-side Supabase client using @supabase/ssr.
 * This ensures sessions are stored in cookies, making them accessible to Middleware and Server Components.
 */
export const supabase = createBrowserClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
