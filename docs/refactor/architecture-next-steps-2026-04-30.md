# Proximos passos da arquitetura

Criado em: 2026-04-30
Atualizado em: 2026-05-02

## Status da main remota

- `origin/main` foi buscada em 2026-05-02 e esta em `e6e9756` (`Refactor reservations and public page data flow (#316)`).
- A `main` local foi fast-forward para `origin/main`.
- Commits novos desde a ultima versao deste plano:
  - `d499a49` - `Refactor clients, hotels, and wings domains (#315)`
  - `e6e9756` - `Refactor reservations and public page data flow (#316)`

## Verificacao conhecida

A ultima verificacao completa documentada para este plano foi executada contra uma copia limpa da `main` anterior em `/tmp/pawsada-main-audit`.

- `npm run lint`: passou com exit code 0, mantendo warnings existentes.
- `npm run test -- --runInBand`: passou com exit code 0.
- `npm run build`: passou com exit code 0, mantendo warnings conhecidos de Edge Runtime/Supabase/PostHog, cache do webpack e Browserslist.

Esta atualizacao revisou a `origin/main@e6e9756` e atualizou o plano. Como a mudanca deste documento e apenas de documentacao, uma nova rodada completa de lint/test/build nao foi necessaria para alterar runtime.

## O que ja foi concluido

### 1. Higiene de tooling

Status: concluido.

Evidencias:

- `.gitignore` ignora `.worktrees/`.
- `eslint.config.js` ignora `.next`, `node_modules`, `coverage`, `next-env.d.ts` e `.worktrees`.
- `jest.config.mjs` ignora `.next`, `node_modules`, `.worktrees` e `coverage`.

Impacto: a verificacao padrao deixou de ser poluida por worktrees, cobertura e artefatos do Next.

### 2. Query keys por dominio

Status: concluido para a primeira onda e ampliado depois.

Evidencias:

- `src/domains/reservations/queryKeys.ts`
- `src/domains/hotels/queryKeys.ts`
- `src/domains/wings/queryKeys.ts`
- `src/domains/clients/queryKeys.ts`

Impacto: os literais de query keys foram migrados para factories de dominio, incluindo a expansao para clientes no PR `#315`.

### 3. Invalidation helpers de reservas

Status: concluido.

Evidencias:

- `src/domains/reservations/queryInvalidation.ts`
- Uso em `src/views/app/reservations/hooks.ts`
- Uso em `src/views/app/today/hooks.ts`
- Uso em `src/views/app/calendar/CalendarPage.tsx`

Impacto: a invalidacao de reservas esta centralizada e as telas usam builders especificos para preservar diferencas entre today, calendar e reservations.

### 4. Builder de availability

Status: concluido e ajustado.

Evidencias:

- `src/domains/reservations/buildAvailabilityPayloads.ts`
- `src/domains/reservations/buildAvailabilityPayloads.test.ts`
- Uso em `src/views/app/reservations/hooks.ts`
- Uso em `src/views/app/today/hooks.ts`
- Uso em `src/domains/public-page/publicPage.ts`

Impacto: removeu duplicacao de montagem de availability nas telas internas e na pagina publica.

Observacao: o PR `#315` removeu a dependencia interna do dominio de reservas em `@/lib/capacity/capacityEngine`, fazendo os imports apontarem diretamente para os services do dominio.

### 5. Centralizacao da logica de reservas

Status: avancado.

Evidencias:

- `src/domains/reservations/repositories/reservations.ts`
- `src/domains/reservations/repositories/reservationPets.ts`
- `src/domains/reservations/services/capacityEngine.ts`
- `src/domains/reservations/services/createReservationFlow.ts`
- `src/domains/reservations/services/reservationValidation.ts`
- `src/domains/reservations/services/reservationEditing.ts`
- `src/domains/reservations/messaging/*`
- `src/domains/reservations/schemas/reservationSchemas.ts`

Impacto: reservas agora concentra criacao, capacidade, validacao, messaging e edicao em `src/domains/reservations`. `app/(app)/(protected)/reservations/actions.ts` foi reduzido para adaptador de rota no PR `#312`.

Lacuna restante: `src/domains/reservations/services/createReservationFlow.ts` e `src/domains/reservations/services/reservationEditing.ts` ainda importam pets/tutores via shims de `@/lib/supabase/pets` e `@/lib/supabase/tutors`.

### 6. Dominios de clientes, hotels e wings

Status: concluido como primeira migracao.

Evidencias:

- `src/domains/clients/actions.ts`
- `src/domains/clients/api.ts`
- `src/domains/clients/repositories/pets.ts`
- `src/domains/clients/repositories/tutors.ts`
- `src/domains/clients/types.ts`
- `src/domains/hotels/repositories/hotels.ts`
- `src/domains/hotels/payloads.ts`
- `src/domains/wings/repositories/wings.ts`

Impacto: o PR `#315` retirou a maior parte da regra de clientes, hotels e wings de `src/lib/supabase/*` e transformou os arquivos antigos em shims.

Lacuna restante: alguns consumidores ainda importam tipos/servicos pelos shims legados.

### 7. Public page data flow

Status: concluido como primeira extracao.

Evidencias:

- `src/domains/public-page/publicPage.ts`
- `src/domains/public-page/publicPage.test.ts`
- `app/hotel/[slug]/page.tsx`

Impacto: a pagina publica deixou de concentrar a leitura de hotel, wings, reservas de availability e montagem de payload no route component. O route agora delega para `getPublicHotelPageData`.

Lacuna restante: `src/domains/public-page/publicPage.ts` ainda chama `getSupabaseStaticClient` diretamente. Isso e aceitavel como repositorio de dominio, mas vale separar queries cacheadas de montagem de view model se o arquivo crescer.

### 8. Hooks de tela para reservations e today

Status: concluido como primeira extracao.

Evidencias:

- `src/views/app/reservations/hooks.ts`
- `src/views/app/reservations/ReservationsPage.tsx`
- `src/views/app/today/hooks.ts`
- `src/views/app/today/TodayPage.tsx`

Impacto: `ReservationsPage.tsx` e `TodayPage.tsx` ficaram bem menores e passaram a delegar queries, availability, mutations, invalidation e toasts para hooks de tela.

Lacuna restante: os hooks ainda sao grandes e misturam data fetching, mutation orchestration, toast copy e estado de superficies. Esta etapa reduziu o tamanho dos componentes, mas nao separou completamente responsabilidades.

## Riscos atuais

1. Os shims em `src/lib` ainda sao necessarios, mas o risco agora e prolongar a dependencia por tipos e testes legados.
2. `src/domains/reservations/services/createReservationFlow.ts` e `src/domains/reservations/services/reservationEditing.ts` ainda dependem de `@/lib/supabase/pets` e `@/lib/supabase/tutors`.
3. `src/views/app/reservations/hooks.ts` ainda concentra muita orquestracao de tela, incluindo mutation flow, toasts e invalidation.
4. `src/views/app/today/hooks.ts` tem o mesmo padrao em escala menor.
5. Auth ainda usa `src/lib/supabase/auth` em telas como `src/views/auth/Login.tsx`, `src/views/auth/Signup.tsx`, `src/views/auth/ForgotPassword.tsx` e hooks como `src/hooks/useLogout.ts`.
6. `src/components/tutors/TutorCombobox.tsx` ainda importa tipos de `@/lib/supabase/tutors`.
7. Muitos testes ainda importam ou mockam caminhos legados de `@/lib/reservations/*`, `@/lib/messages/*` e `@/lib/supabase/*`.

## Proxima sequencia de PRs

### PR 1. Remover dependencias de pets/tutores via shims dentro de reservas

Escopo:

- Atualizar `src/domains/reservations/services/createReservationFlow.ts` para importar de `src/domains/clients/repositories/tutors` e `src/domains/clients/repositories/pets`.
- Atualizar `src/domains/reservations/services/reservationEditing.ts` da mesma forma.
- Manter `src/lib/supabase/pets.ts` e `src/lib/supabase/tutors.ts` como shims para consumidores ainda nao migrados.

Risco: Medio. Reservas dependem destes caminhos em criacao, edicao e validacao de pets.

Nao alterar: criacao de tutor/pet, vinculo de pets na reserva, formato de erro, rollback e autorizacao.

### PR 2. Migrar consumidores restantes de tipos de tutor/pet para `src/domains/clients`

Escopo:

- Atualizar `src/components/tutors/TutorCombobox.tsx`.
- Atualizar `src/components/tutors/__tests__/TutorCombobox.test.tsx`.
- Atualizar `src/views/app/today/NewReservationDrawer.tsx`.
- Atualizar testes de new reservation que usam `WingAvailabilityPayload` ou tipos de tutor/pet via `@/lib/*`.

Risco: Baixo a Medio. Deve ser majoritariamente import-only, mas afeta componentes usados em fluxos de reserva.

Nao alterar: comportamento de busca de tutor, UX do combobox ou payloads de reserva.

### PR 3. Separar hooks de tela em queries e mutations

Escopo:

- Dividir `src/views/app/reservations/hooks.ts` em hooks menores, por exemplo data queries, status mutation, stay mutation e edit-surface helpers.
- Dividir `src/views/app/today/hooks.ts` em data queries, quick check-in mutation e availability derivation.
- Preservar os mesmos retornos para `ReservationsPage.tsx` e `TodayPage.tsx` sempre que possivel.

Risco: Medio. A extracao mexe em estado local, invalidations e toasts.

Nao alterar: copy de toast, ordem de invalidacao, comportamento de batch, dialogs/drawers ou analytics.

### PR 4. Migrar mocks e testes dos shims legados

Escopo:

- Trocar imports de teste de `@/lib/reservations/*` para `@/domains/reservations`.
- Trocar imports de teste de `@/lib/supabase/reservations` para `@/domains/reservations`.
- Trocar imports de teste de `@/lib/messages/*` para `@/domains/reservations/messaging` ou exports publicos do dominio.

Risco: Baixo. Deve ser import-only, mas pode expor mocks acoplados a detalhes antigos.

Nao alterar: asserts de comportamento.

### PR 5. Normalizar auth como fronteira explicita

Escopo:

- Decidir se auth fica em `src/domains/platform/auth`, `src/domains/auth` ou segue como infra documentada.
- Migrar `src/views/auth/Login.tsx`, `src/views/auth/Signup.tsx`, `src/views/auth/ForgotPassword.tsx` e `src/hooks/useLogout.ts` para essa fronteira.
- Manter compatibilidade com `src/lib/supabase/auth.ts` enquanto testes e consumidores antigos existirem.

Risco: Medio. Auth recovery, login e logout sao fluxos sensiveis.

Nao alterar: redirects, mensagens de erro, reset password flow, limpeza de storage ou session handling.

### PR 6. Isolar view model da public page

Escopo:

- Separar queries cacheadas de `src/domains/public-page/publicPage.ts` da montagem de `PublicHotelPageData`.
- Manter `getPublicHotelPageData` como fachada publica.
- Preservar teste `src/domains/public-page/publicPage.test.ts`.

Risco: Baixo a Medio. A area e sensivel por ser publica, mas a mudanca pode ser estrutural e pequena.

Nao alterar: `unstable_cache`, revalidate, slug publishing, availability ou status de reserva publica.

### PR 7. Remover shims legados quando nao houver consumidores

Escopo:

- Rodar `rg "@/lib/(supabase|reservations|capacity|messages)" src app`.
- Remover shims especificos apenas quando nao houver imports runtime nem mocks necessarios.
- Atualizar exports publicos dos dominios para evitar deep imports instaveis.

Risco: Baixo. Deve acontecer depois dos PRs anteriores.

Nao alterar: comportamento runtime.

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
    api.ts
    queryKeys.ts
    repositories/
    types.ts
  hotels/
    payloads.ts
    queryKeys.ts
    repositories/
  wings/
    queryKeys.ts
    repositories/
  onboarding/
    actions.ts
    schemas/
    mappers/
  public-page/
    publicPage.ts
  platform/
    analytics.ts
    runtimeConfig.ts

src/views/
  # composicao client-side e hooks especificos de tela

src/components/
  # UI compartilhada e componentes reutilizaveis

src/lib/
  # utilitarios e infra cross-cutting; shims legados apenas enquanto houver migracao

src/integrations/supabase/
  # clients e tipos gerados
```

Regra pratica para novos PRs: codigo novo de produto deve importar de `@/domains/*`; `@/lib/*` so deve ser usado para utilitarios cross-cutting, auth enquanto nao houver fronteira nova, ou shims temporarios em arquivos ainda nao migrados.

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
