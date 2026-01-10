import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("Supabase URL/anon key não configurados para uso no servidor.");
}

/**
 * Factory para criar cliente Supabase com contexto de sessão do usuário.
 * Use em Server Actions e Route Handlers para ter acesso à autenticação.
 * 
 * IMPORTANTE: Esta função usa `cookies()` do Next.js, então só pode ser
 * chamada dentro de Server Components, Server Actions ou Route Handlers.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // setAll pode falhar em Server Components (apenas leitura)
          // Isso é esperado quando chamado fora de uma mutation
        }
      },
    },
  });
}

/**
 * @deprecated Use `createSupabaseServerClient()` para ter contexto de sessão.
 * Este cliente não tem acesso aos cookies e `auth.getUser()` retornará null.
 * Mantido apenas para compatibilidade com código legado.
 */
export { createSupabaseServerClient as createServerClient };

/**
 * Cliente estático para uso em Server Components com unstable_cache.
 * Não tem contexto de sessão, mas funciona em funções cacheadas.
 * Use APENAS para leitura de dados públicos (ex: página de hotel).
 */
import { createClient } from "@supabase/supabase-js";
export const supabaseStaticClient = createClient<Database>(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
