# Runtime Public Config — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Tornar a configuração pública do frontend independente de build env em plataformas SSR via Docker.

**Architecture:** O app deixa de embutir `NEXT_PUBLIC_*` diretamente no bundle client e passa a carregar uma configuração pública em runtime via script servido pelo próprio Next.js. O servidor continua usando `process.env` normalmente para middleware e rotas server-side.

**Tech Stack:** Next.js App Router, Route Handlers, client runtime bootstrap, Supabase, PostHog

---

## Decision

A Pawsada vai usar `window.__PAWSADA_PUBLIC_CONFIG__` como fonte de verdade para configuração pública no browser.

## Context

Na Trapiche SSR, as envs estão disponíveis no deploy, mas não entram de forma confiável no bundle client durante o `next build`. Isso quebra a inicialização do Supabase no browser.

## Consequences

- O frontend não depende mais de build env para variáveis públicas.
- A solução continua segura porque só expõe valores já públicos.
- Middleware e APIs server-side permanecem usando `process.env`.
- Metadata, sitemap e robots podem ser ajustados numa segunda etapa se necessário.

## Allowlist de variáveis públicas

| Chave | Env source |
|-------|-----------|
| `supabaseUrl` | `NEXT_PUBLIC_SUPABASE_URL` |
| `supabaseAnonKey` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `appOrigin` | `NEXT_PUBLIC_APP_ORIGIN` |
| `marketingOrigin` | `NEXT_PUBLIC_MARKETING_ORIGIN` |
| `posthogHost` | `NEXT_PUBLIC_POSTHOG_HOST` |
| `posthogProjectToken` | `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` |

**NUNCA expor:**
- `SUPABASE_SERVICE_ROLE_KEY`
- `EDGE_INTERNAL_FUNCTION_SECRET`
- `CLOUDFLARE_RATE_LIMIT_SECRET`
- qualquer segredo interno

## Files

- Create: `src/lib/publicRuntimeConfig.ts`
- Create: `app/api/runtime-config/route.ts`
- Modify: `app/layout.tsx`
- Modify: `src/integrations/supabase/client.ts`
- Modify: `src/components/providers/PostHogProvider.tsx`
- Modify: `src/lib/appDomain.ts`
- Modify: `src/test/setup.ts`
