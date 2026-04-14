import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";
import { getBrowserPublicRuntimeConfig } from "@/lib/publicRuntimeConfig";

function getSupabaseUrl() {
  return getBrowserPublicRuntimeConfig().supabaseUrl;
}

function getSupabaseKey() {
  return getBrowserPublicRuntimeConfig().supabaseAnonKey;
}

let _supabaseClient: ReturnType<typeof createBrowserClient<Database>> | null = null;

function createSupabaseClient() {
  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  
  if (!url || !key) {
    throw new Error("Supabase URL/anon key não configurados. Verifique seu .env.");
  }
  
  return createBrowserClient<Database>(url, key);
}

/**
 * Client-side Supabase client using @supabase/ssr.
 * This ensures sessions are stored in cookies, making them accessible to Middleware and Server Components.
 */
export const supabase = new Proxy({} as ReturnType<typeof createBrowserClient<Database>>, {
  get(_, prop) {
    if (!_supabaseClient) {
      _supabaseClient = createSupabaseClient();
    }
    const value = _supabaseClient[prop as keyof typeof _supabaseClient];
    if (typeof value === "function") {
      return value.bind(_supabaseClient);
    }
    return value;
  },
});
