# Proximos passos da arquitetura

Data: 2026-04-30

## Base avaliada

- `main` esta sincronizada com `origin/main` em `26ef931` (`refactor: centralize reservation logic in domain (#309)`).
- Esta avaliacao cobre os PRs de arquitetura ja aplicados depois da auditoria inicial.
- O objetivo deste documento e orientar a proxima sequencia de refactors sem alterar comportamento, schema, migrations, generated types, env vars ou design.

## Verificacao executada

Os comandos foram executados contra uma copia limpa da `main` em `/tmp/pawsada-main-audit`, com `node_modules` e `.env` apontando para o workspace local.

- `npm run lint`: passou com exit code 0. Restam 58 warnings existentes, principalmente `@typescript-eslint/no-explicit-any` em testes.
- `npm run test -- --runInBand`: passou com exit code 0. Resultado: 96 suites e 630 testes. Ainda aparecem avisos existentes de `HTMLCanvasElement.prototype.getContext` em testes de assinatura e `DialogContent requires DialogTitle` nos testes do drawer de detalhes de reserva.
- `npm run build`: passou com exit code 0. A build ainda emite warnings conhecidos de Edge Runtime envolvendo Supabase/PostHog, cache do webpack e Browserslist desatualizado.

## Implementacoes avaliadas

### 1. Higiene de tooling

Status: implementado e adequado.

Evidencias:

- `.gitignore` ignora `.worktrees/`.
- `eslint.config.js` ignora `.next`, `node_modules`, `coverage`, `next-env.d.ts` e `.worktrees`.
- `jest.config.mjs` ignora `.next`, `node_modules`, `.worktrees` e `coverage`.

Impacto: a verificacao padrao deixou de ser poluida por worktrees, cobertura e artefatos do Next. Este era o pre-requisito correto antes de continuar refactors maiores.

Proximo ajuste opcional: reduzir warnings de lint em testes quando os arquivos forem tocados por outros motivos.

### 2. Query keys por dominio

Status: primeira onda implementada.

Evidencias:

- `src/domains/reservations/queryKeys.ts`
- `src/domains/hotels/queryKeys.ts`
- `src/domains/wings/queryKeys.ts`

Impacto: os fluxos principais de reservas, hoje, calendario, settings e sidebar ja passaram a depender de factories em vez de literais soltos.

Lacunas restantes:

- Ainda falta uma estrategia equivalente para clientes/tutores/pets.
- Alguns testes e componentes continuam acoplados a caminhos legados de `@/lib/*`, o que mantem mocks e tipos presos aos shims.

### 3. Invalidation helpers de reservas

Status: implementado de forma segura.

Evidencias:

- `src/domains/reservations/queryInvalidation.ts`
- Uso em `src/views/app/reservations/ReservationsPage.tsx`
- Uso em `src/views/app/today/TodayPage.tsx`
- Uso em `src/views/app/calendar/CalendarPage.tsx`

Impacto: a invalidacao ficou centralizada sem alterar, aparentemente, a granularidade dos targets originais. Builders como `todayStayTargets`, `reservationsCreateTargets` e `calendarStayTargets` preservam a diferenca entre telas.

Risco residual: ao extrair hooks de mutacao, nao misturar essa centralizacao com mudanca de semantica de batch. Hoje as telas ainda diferem entre execucao sequencial e paralela.

### 4. Builder de availability

Status: implementado e coberto por teste.

Evidencias:

- `src/domains/reservations/buildAvailabilityPayloads.ts`
- `src/domains/reservations/buildAvailabilityPayloads.test.ts`
- Uso em `src/views/app/reservations/ReservationsPage.tsx`
- Uso em `src/views/app/today/TodayPage.tsx`
- Uso em `app/hotel/[slug]/page.tsx`

Impacto: removeu duplicacao relevante entre telas internas e a pagina publica de hotel.

Lacuna arquitetural: `src/domains/reservations/buildAvailabilityPayloads.ts` ainda importa `buildWingCalendar`, `createCapacityContext` e tipos de `@/lib/capacity/capacityEngine`. Como `src/lib/capacity/capacityEngine.ts` agora e um shim para o dominio, isso cria uma dependencia conceitual ruim: dominio -> lib shim -> dominio. O proximo PR deve trocar estes imports para caminhos diretos dentro de `src/domains/reservations/services`.

### 5. Centralizacao da logica de reservas

Status: bom primeiro corte, ainda em transicao.

Evidencias:

- `src/domains/reservations/repositories/reservations.ts`
- `src/domains/reservations/repositories/reservationPets.ts`
- `src/domains/reservations/services/capacityEngine.ts`
- `src/domains/reservations/services/createReservationFlow.ts`
- `src/domains/reservations/services/reservationValidation.ts`
- `src/domains/reservations/messaging/*`
- `src/domains/reservations/schemas/reservationSchemas.ts`
- Shims legados em `src/lib/reservations/*`, `src/lib/capacity/*`, `src/lib/messages/*` e `src/lib/supabase/reservations.ts`.

Impacto: o dominio de reservas passou a ser o lugar real da maior parte da regra de negocio. Os shims em `src/lib` preservam compatibilidade e reduzem risco de um corte grande.

Lacunas restantes:

- Servicos de reservas ainda dependem de repositorios/tipos legados de `@/lib/supabase/hotels`, `@/lib/supabase/wings`, `@/lib/supabase/tutors` e `@/lib/supabase/pets`.
- `app/(app)/(protected)/reservations/actions.ts` ainda concentra edicao de reserva, leituras service-role, validacoes e chamadas a pets/tutores.
- Views e testes ainda importam tipos por `@/lib/supabase/*` e alguns mocks ainda apontam para `@/lib/reservations/*`.

## Riscos encontrados

1. A `main` esta saudavel nos comandos obrigatorios, mas ainda tem warnings que podem esconder ruido em PRs futuros. Nao bloquear por isso, mas registrar quando um PR novo aumentar warnings.
2. Os shims em `src/lib` sao intencionais por enquanto. O risco e novos arquivos voltarem a importar os shims em vez dos dominios.
3. `ReservationsPage.tsx` e `TodayPage.tsx` melhoraram, mas continuam orquestrando queries, mutations, toasts, superficies e estado local demais.
4. Clientes, onboarding e public page ainda nao receberam o mesmo nivel de centralizacao que reservas.
5. A fronteira entre `src/domains/reservations` e `src/lib` ainda nao esta completamente limpa por causa dos imports internos via shims.

## Proxima sequencia de PRs

### PR 1. Corrigir imports internos do dominio de reservas

Escopo:

- Trocar imports internos de `src/domains/reservations/*` que ainda passam por `@/lib/capacity/*`, `@/lib/reservations/*` ou `@/lib/messages/*`.
- Manter os shims em `src/lib` para consumidores externos ainda nao migrados.
- Comecar por `src/domains/reservations/buildAvailabilityPayloads.ts`.

Risco: Baixo. Deve ser uma mudanca mecanica de import path.

Nao alterar: assinatura publica dos helpers, snapshots de availability e regras de capacidade.

### PR 2. Extrair edicao de reservas das route actions

Escopo:

- Mover a regra reutilizavel de `app/(app)/(protected)/reservations/actions.ts` para `src/domains/reservations/services` ou `src/domains/reservations/actions.ts`.
- Deixar `app/**/actions.ts` como adaptador de rota, autenticacao e formato de retorno.
- Preservar exatamente chamadas service-role, ordem de validacao e mensagens retornadas.

Risco: Medio a Alto. O arquivo mistura regra de negocio, persistencia, validacao e autorizacao.

Nao alterar: permissoes, formato de erro, status de reserva, vinculacao de pets e semantica de rollback.

### PR 3. Criar o dominio de clientes

Escopo:

- Criar `src/domains/clients`.
- Mover schemas, tipos e operacoes de tutor/pet usados por `app/(app)/(protected)/clients/actions.ts`.
- Mover leitura client-side de `src/views/app/clients/api.ts` para uma API de dominio.
- Introduzir query keys de clientes.

Risco: Medio. Ha service-role e fluxo CRUD sensivel.

Nao alterar: RLS assumida, mensagens de erro, normalizacao de telefone/e-mail e comportamento dos drawers de clientes/pets.

### PR 4. Consolidar wings e hotels fora de `src/lib/supabase`

Escopo:

- Mover repositorios/tipos de `src/lib/supabase/wings.ts` para `src/domains/wings`.
- Mover repositorios/tipos de `src/lib/supabase/hotels.ts` para `src/domains/hotels`.
- Transformar os arquivos antigos em shims temporarios.
- Atualizar `CapacitySettings`, onboarding autosave e public page para importar dos dominios.

Risco: Medio. Estes tipos atravessam settings, onboarding, reservas e pagina publica.

Nao alterar: payloads de upsert, coercao de forms, slugs, publicacao da pagina publica e calculo de capacidade.

### PR 5. Reduzir orquestracao das views de reservas e hoje

Escopo:

- Extrair hooks de query/mutation de `src/views/app/reservations/ReservationsPage.tsx`.
- Extrair hooks equivalentes de `src/views/app/today/TodayPage.tsx`.
- Manter componentes visuais e ordem de renderizacao intactos.

Risco: Medio. Ha muitos estados locais e superficies lazy-loaded.

Nao alterar: design, toasts, criterios de invalidacao, ordem de dialogs/drawers e semantica de batch.

### PR 6. Normalizar public page e onboarding

Escopo:

- Criar repositorio/servico de leitura para `app/hotel/[slug]/page.tsx` sob `src/domains/public-page`.
- Mover payload builders de onboarding/hotel para `src/domains/onboarding` ou `src/domains/hotels`, conforme responsabilidade final.
- Remover imports diretos de `@/lib/supabase/hotels` da API de autosave.

Risco: Medio. Public booking e onboarding sao fluxos criticos de entrada.

Nao alterar: ISR/cache, status de reserva publica, rate limit, redirect e formato salvo no draft.

### PR 7. Limpeza final de shims e imports legados

Escopo:

- Migrar imports restantes de views/testes de `@/lib/reservations/*`, `@/lib/capacity/*`, `@/lib/messages/*` e `@/lib/supabase/*`.
- Quando nao houver consumidores, remover shims especificos de `src/lib`.
- Atualizar mocks de testes para os novos contratos de dominio.

Risco: Baixo a Medio. A maior parte deve ser mecanica, mas testes podem mascarar contratos antigos.

Nao alterar: comportamento runtime. Este PR deve ser import-only sempre que possivel.

## Arquitetura alvo revisada

```text
app/
  **/page.tsx        # wrappers de rota
  **/actions.ts      # adaptadores especificos da rota
  **/loading.tsx     # skeletons

src/domains/
  reservations/
    actions.ts
    queryKeys.ts
    queryInvalidation.ts
    repositories/
    services/
    schemas/
    messaging/
  clients/
    actions.ts
    queryKeys.ts
    repositories/
    schemas/
  hotels/
    queryKeys.ts
    repositories/
    schemas/
    mappers/
  wings/
    queryKeys.ts
    repositories/
    schemas/
    mappers/
  onboarding/
    actions.ts
    schemas/
    mappers/
  public-page/
    repositories/
    services/
  platform/
    analytics.ts
    runtimeConfig.ts

src/views/
  # composicao client-side, hooks de tela e componentes especificos de tela

src/components/
  # UI compartilhada e componentes reutilizaveis

src/lib/
  # utilitarios e infra cross-cutting; shims legados apenas enquanto houver migracao

src/integrations/supabase/
  # clients e tipos gerados
```

Regra pratica para novos PRs: codigo novo de produto deve importar de `@/domains/*`; `@/lib/*` so deve ser usado para utilitarios cross-cutting ou shims em arquivos ainda nao migrados.

## O que nao deve mudar ainda

- Schemas, migrations, RLS, buckets, env vars e `src/integrations/supabase/types.ts`.
- Regras de disponibilidade, capacidade, blocked periods, soft holds, precificacao e status de estadia.
- Fluxos visuais, copy, mobile drawers, dialogs desktop, skeletons e design tokens.
- Semantica de cache invalidation, especialmente diferencas entre today, calendar e reservations.
- Contratos publicos de actions enquanto as views ainda dependem deles.

## Definition of Done for future refactors

- O PR tem um unico objetivo arquitetural e nao mistura refactor com feature/fix visual.
- Imports novos de regra de produto apontam para `@/domains/*`, nao para shims em `@/lib/*`.
- Shims legados permanecem ate todos os consumidores serem migrados.
- Testes cobrem qualquer helper movido que carregue regra de negocio.
- `npm run lint`, `npm run test` e `npm run build` foram executados e qualquer warning/falha existente foi documentado.
- Nenhuma mudanca em schema, env, generated types, RLS, copy ou design entrou junto com o refactor.
