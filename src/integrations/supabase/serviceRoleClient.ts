import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let _supabaseServiceRole: ReturnType<typeof createClient<Database>> | null = null;

/**
 * Service-role Supabase client destinado apenas a operações seguras no backend.
 * Nunca importe este cliente em componentes/client-side.
 */
export function getSupabaseServiceRole() {
  if (!_supabaseServiceRole) {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase URL/service role key não configurados para uso no servidor.");
    }
    _supabaseServiceRole = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return _supabaseServiceRole;
}

/** @deprecated Use getSupabaseServiceRole() instead */
export const supabaseServiceRole = new Proxy({} as ReturnType<typeof createClient<Database>>, {
  get(_, prop) {
    const client = getSupabaseServiceRole();
    return client[prop as keyof typeof client];
  },
});
