# Pawsada (Next.js)

Aplicação Next.js (App Router) com Tailwind e Supabase para gestão de hotéis pet.

## Como rodar
- Node 18+.
- Instale dependências: `npm install`.
- Dev server: `npm run dev`.
- Lint: `npm run lint`.
- Build: `npm run build`.
- Testes: `npm run test`.

## Variáveis de ambiente
Copie `.env.example` para `.env` e ajuste:
- `NEXT_PUBLIC_SUPABASE_URL` – URL do projeto Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` – chave pública `anon`.
- `NEXT_PUBLIC_APP_ORIGIN` – origem do app (ex.: `http://localhost:3000`).
- `NEXT_PUBLIC_MARKETING_ORIGIN` – origem do marketing (ex.: `http://localhost:3000`).

## Estrutura
- `app/` – rotas Next (landing em `app/page.tsx`, área autenticada em `app/(app)/...`).
- `src/domains/*` – fonte de verdade dos domínios de produto (hotels, reservations, wings, onboarding, platform, public-page).
- `src/views` – composição de telas client-side.
- `src/components` e `src/components/ui` – componentes reutilizáveis.
- `src/integrations/supabase` – clientes/tipos Supabase (infraestrutura).
- `src/lib` – utilitários compartilhados e infraestrutura transversal.
- `public/` – assets estáticos.

## Supabase
O cliente usa `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Configure os redirecionamentos do Supabase para `http://localhost:3000` (e o domínio público) conforme fluxos de auth/reset presentes no app.
