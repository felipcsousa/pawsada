# Pawsada

Aplicação web mobile-first para **gestão de hotéis e creches pet**: onboarding da operação, agenda de reservas, clientes/tutores, áreas do hotel, página pública por estabelecimento e configurações — construída como SaaS multi-tenant sobre Supabase.

**Demo:** [pawsada.vercel.app](https://pawsada.vercel.app) · **Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Supabase (Postgres, Auth, RLS), Jest + Testing Library.

## Galeria

![Landing page do Pawsada](docs/screenshots/landing.png)

*Página inicial em produção: [pawsada.vercel.app](https://pawsada.vercel.app).*

## Principais fluxos

- **Onboarding da operação:** configuração inicial do hotel, áreas e capacidade em poucos passos.
- **Hoje / Agenda / Reservas:** visão operacional do dia, calendário e gestão de reservas com regras de disponibilidade e períodos.
- **Clientes e tutores:** cadastro, histórico e contato por WhatsApp.
- **Página pública do hotel:** página por slug com informações e captação, servida com SEO/ISR.
- **Configurações:** dados da conta, capacidade, página pública e preferências da operação.
- **Autenticação completa:** signup, login, recuperação/redefinição de senha e rotas protegidas.

## Arquitetura

- **Domínios de produto** em `src/domains/*` (`hotels`, `reservations`, `wings`, `clients`, `onboarding`, `public-page`, `platform`), cada um com schemas, actions, repositories e services.
- **Rotas Next.js** em `app/` — área pública, autenticação, onboarding e área protegida (`today`, `calendar`, `clients`, `reservations`, `public-page`, `settings`).
- **Supabase** para banco, autenticação e storage, com **29 migrations SQL**, funções RPC, políticas RLS e Edge Function `cleanup-expired-holds`.
- **Camada de apresentação** com primitivos shadcn/ui, `ResponsiveSurface` (dialog no desktop, bottom sheet no mobile), skeletons por rota e diretrizes de acessibilidade/touch.
- **Infraestrutura de segurança:** middleware com headers/CSP, service role isolado no servidor, rate-limit worker na Cloudflare e validação Zod nas fronteiras.

## Segurança e multi-tenancy

- Isolamento por hotel via Row Level Security no Postgres; a service role key fica restrita ao servidor e nunca é exposta no cliente.
- Fluxos de autenticação com testes dedicados de segurança (login, reset, signup, redirects).
- Endpoints sensíveis com validação de entrada, mensagens de erro sanitizadas e headers de segurança.
- `.env.example` documenta apenas placeholders; segredos ficam fora do repositório.

## Rodando localmente

Requer Node 20+.

```bash
npm install
cp .env.example .env      # preencha os valores do seu projeto Supabase
npm run dev               # http://localhost:3000
npm run lint
npm run test
npm run build
```

### Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave pública `anon` |
| `NEXT_PUBLIC_APP_ORIGIN` | origem do app (ex.: `http://localhost:3000`) |
| `NEXT_PUBLIC_MARKETING_ORIGIN` | origem do marketing |
| `SUPABASE_SERVICE_ROLE_KEY` | chave server-only para tarefas administrativas |
| `INTERNAL_FUNCTION_SECRET` / `CLOUDFLARE_RATE_LIMIT_SECRET` | autenticação de rotinas internas/edge |

## Testes e qualidade

- **Jest + Testing Library** com cerca de **110 suítes de teste** cobrindo fluxos críticos de auth, onboarding, agenda, reservas, clientes e página pública.
- `npm run test:coverage` para cobertura; `npm run lint` para ESLint; scripts de auditoria para duplicação e `findDOMNode`.
- CI em `.github/workflows/ci.yml` com lint, testes e build.

## Estrutura

```text
app/                    rotas Next.js (público, auth, onboarding, área protegida, API)
src/domains/            regras, schemas, actions e repositórios por domínio
src/views/              telas e composição client-side
src/components/         componentes reutilizáveis e primitivos UI
src/integrations/supabase/  clientes e tipos Supabase
src/lib/                utilitários e infraestrutura transversal
supabase/               migrations, functions e config
docs/                   guias de design, UI, conteúdo, planos e arquivos históricos
workers/rate-limit/     worker de rate limit para Cloudflare
```

## Exemplos

Configuração local mínima:

```env
NEXT_PUBLIC_SUPABASE_URL="https://<seu-projeto>.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="<sua-anon-key>"
NEXT_PUBLIC_APP_ORIGIN="http://localhost:3000"
```

Comandos mais usados:

```bash
npm run dev                  # app em http://localhost:3000
npm test -- reservations     # roda uma fatia da suíte
npm run test:coverage        # cobertura completa
```

Rotas principais: `/hotel/[slug]` (página pública por estabelecimento), `/auth/login`, `/onboarding`, `/today`, `/calendar`, `/clients`, `/reservations` e `/settings`.

## Documentação

- [DESIGN.md](DESIGN.md) — sistema visual e decisões de interface.
- [AGENTS.md](AGENTS.md) — convenções do repositório e regras de desenvolvimento.
- [docs/CONTENT_GUIDELINES.md](docs/CONTENT_GUIDELINES.md), [docs/BORDER_RADIUS_GUIDELINES.md](docs/BORDER_RADIUS_GUIDELINES.md) e [docs/COLOR_SCALES.md](docs/COLOR_SCALES.md) — guias de UI.

## Status

Projeto arquivado para portfólio. Reflete uma aplicação de gestão pet completa, com foco em UX mobile, arquitetura por domínios e segurança multi-tenant.
