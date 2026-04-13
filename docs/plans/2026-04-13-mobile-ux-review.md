# Mobile UX Review — Execution Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Melhorar a experiência de uso em smartphones sem adicionar funcionalidades novas — apenas ergonomia, clareza, consistência e adesão ao design system existente.

**Branch:** `ux/mobile-review`
**Worktree:** `.worktrees/ux-mobile-review`

---

## Architecture Decisions

- **Abordagem híbrida**: extrair o mínimo de fundação compartilhada e aplicar nos fluxos críticos primeiro. Sem redesign amplo.
- **Design system guardrails**: preservar tokens de cor, spacing, radius e shadow em `src/index.css`. Não trocar a linguagem visual; apenas normalizar o uso.
- **Surface rule (docs/SURFACE_COMPONENTS_GUIDELINES.md)**: mobile = sempre `Drawer`. Desktop pode usar `Dialog` ou `Sheet`.
- **Touch targets**: mínimo 44x44px.

---

## Onda 1 — Impacto alto e transversal

### Task 0: Criar worktree isolada
- Criar branch `ux/mobile-review` a partir de `main` (ou branch atual)
- Criar worktree em `.worktrees/ux-mobile-review`
- Rodar `npm install` e verificar que `npm run build` passa
- Verificar que `.worktrees/` está no `.gitignore`

### Task 1: Normalizar fundações mobile
**Objetivo:** Criar `ResponsiveSurface` component e limpar duplicação de tokens.

**Files:**
- Create: `src/components/ui/responsive-surface.tsx`
- Modify: `src/index.css` (remover bloco `:root` duplicado de shadcn defaults)
- Modify: `docs/SURFACE_COMPONENTS_GUIDELINES.md` (adicionar `ResponsiveSurface`)

**Steps:**
1. Em `src/index.css`, unificar os dois blocos `:root` em um só, mantendo os semantic tokens do app e mesclando os defaults do shadcn que não conflitam
2. Criar `src/components/ui/responsive-surface.tsx` — wrapper que renderiza `Drawer` em mobile (`useIsMobile()`) e `Dialog` em desktop, centralizando a regra da guideline
3. Atualizar `docs/SURFACE_COMPONENTS_GUIDELINES.md` documentando o novo component e o padrão de uso
4. Rodar `npm run build` para verificar sem regressões
5. Commit: `refactor: unify duplicate CSS tokens and add ResponsiveSurface component`

### Task 2: Corrigir colisões de camadas fixas no rodapé mobile
**Objetivo:** Bottom nav, FAB, help widget e sticky CTA competem pelo mesmo espaço.

**Files:**
- Modify: `src/components/layouts/AppShell.tsx` (bottom nav z-index)
- Modify: `src/views/app/Reservations.tsx` (FAB positioning)
- Modify: `src/components/support/HelpWidget.tsx` (positioning)
- Modify: `src/views/public/ReservationWidget.tsx` (sticky bar z-index)

**Steps:**
1. Estabelecer escala de z-index fixa: bottom nav = `z-40`, FAB = `z-30`, help widget = `z-20`, sticky CTA = `z-10`, toasts = `z-50`
2. Em `AppShell.tsx`, ajustar bottom nav para `z-40` e adicionar `pb-24` no conteúdo principal para compensar
3. Em `Reservations.tsx`, reposicionar FAB para `bottom-28` (acima da bottom nav, abaixo de toasts) com `z-30`
4. Em `HelpWidget.tsx`, mover para `bottom-28 right-4` com `z-20` (não colide com FAB que está à esquerda/centro)
5. Em `ReservationWidget.tsx`, ajustar sticky bar para `z-10` com `bottom-0`
6. Em mobile, esconder HelpWidget quando bottom sheet/drawer estiver aberto (adicionar prop `hideOnSurface`)
7. Verificar visualmente que não há sobreposição em 375px
8. Commit: `fix: resolve mobile footer layer collisions with z-index scale`

### Task 3: Unificar superfícies mobile em telas reais
**Objetivo:** Migrar componentes que usam `Dialog` em mobile para usar `Drawer`.

**Files:**
- Modify: `src/components/support/HelpWidget.tsx` (Dialog → Drawer mobile)
- Modify: `src/contexts/OnboardingExperienceContext.tsx` (Dialog → Drawer mobile)
- Modify: `src/views/settings/CapacitySettings.tsx` (delete confirmation Dialog → Drawer mobile)
- Opcionalmente usar: `src/components/ui/responsive-surface.tsx` (da Task 1)

**Steps:**
1. Em `HelpWidget.tsx`: envolver o conteúdo do Dialog existente com render condicional `useIsMobile()` → `Drawer` / `Dialog`
2. Em `OnboardingExperienceContext.tsx`: o modal de onboarding em mobile deve usar `Drawer` com `max-h-[90vh]` e indicador de progresso inline
3. Em `CapacitySettings.tsx`: a confirmação de delete em mobile deve ser um `Drawer` ao invés de `Dialog`
4. Se a Task 1 foi completada, refatorar para usar `ResponsiveSurface` nos 3 casos acima
5. Rodar `npm run build` para verificar
6. Commit: `refactor: use Drawer on mobile for HelpWidget, Onboarding and CapacitySettings`

### Task 4: Refatorar Capacity Settings para smartphone
**Objetivo:** Reorganizar hierarquia, master-detail no mobile, reduzir peso explicativo.

**Files:**
- Modify: `src/views/settings/CapacitySettings.tsx`
- Modify: `src/components/layouts/SettingsTabs.tsx` (se necessário para scroll)

**Steps:**
1. Reorganizar layout mobile: lista de alas como master (tocável), formulário de edição como detail em Drawer
2. Reduzir texto explicativo excessivo em mobile — usar collapsible ou tooltips
3. Garantir touch targets >= 44px nos controles de capacidade
4. Adicionar labels visíveis em campos que dependem apenas de placeholder
5. Verificar que formulário funciona sem scroll horizontal em 375px
6. Commit: `refactor: mobile-first capacity settings with master-detail pattern`

### Task 5: Simplificar fluxo de reserva pública no mobile
**Objetivo:** Remover camada escondida, ampliar controles de quantidade, melhorar summary.

**Files:**
- Modify: `src/views/public/ReservationWidget.tsx`
- Modify: `app/hotel/[slug]/page.tsx` (se necessário)

**Steps:**
1. Ampliar controles de quantidade de `h-6 w-6` para `h-11 w-11` (touch target 44px)
2. Trazer summary de preço e datas para dentro do drawer principal, não em sticky bar separado
3. Simplificar fluxo: reduzir de 2 drawers aninhados para 1 drawer com seções
4. Garantir que o CTA principal de confirmar reserva fica sempre visível (não escondido no scroll)
5. Remover ou simplificar a sticky bar inferior em mobile — integrar com o drawer
6. Commit: `refactor: simplify public reservation flow for mobile`

---

## Onda 2 — Refinamento

### Task 6: Melhorar legibilidade do calendário mobile
**Objetivo:** Dias concentram número + indicador + pontos minúsculos em 7 colunas.

**Files:**
- Modify: `src/views/app/calendar/components/CalendarMonthGrid.tsx`

**Steps:**
1. Aumentar tamanho mínimo dos day cells em mobile (`min-h-[52px]` → `min-h-[56px]`)
2. Usar indicadores mais visíveis: dots de 2px → 3px, ou mini badges com número
3. Garantir contraste suficiente entre indicadores e fundo
4. Testar em 375px sem overflow horizontal
5. Commit: `fix: improve calendar day cell legibility on mobile`

### Task 7: Restaurar orientação no onboarding e auth mobile
**Objetivo:** Sidebar some no modal mobile, usuário perde noção de progresso.

**Files:**
- Modify: `src/views/onboarding/Onboarding.tsx`
- Modify: `src/views/onboarding/steps/Step1Identity.tsx`
- Modify: `src/views/onboarding/steps/Step2Species.tsx`
- Modify: `src/views/onboarding/steps/Step3Requirements.tsx`
- Modify: `src/components/onboarding/OnboardingSidebar.tsx`
- Modify: `src/components/layouts/AuthLayout.tsx`

**Steps:**
1. Adicionar progress bar ou stepper horizontal no topo do onboarding mobile
2. Reduzir Step1 (endereço) — considerar campos de endereço em seção collapsible
3. Em AuthLayout mobile, simplificar o hero side para não competir com o form
4. Commit: `fix: restore orientation and progress in mobile onboarding`

### Task 8: Polir landing/marketing mobile
**Objetivo:** Reduzir altura do hero, remover affordances falsas.

**Files:**
- Modify: `src/views/Index.tsx`

**Steps:**
1. Reduzir altura do hero em mobile (`min-h-screen` → `min-h-[70vh]` ou similar)
2. Remover ou desabilitar CTAs que não levam a lugar nenhum (links com `href="#"` ou sem ação)
3. Simplificar seções repetitivas em mobile — usar accordion ou tabs
4. Garantir que pricing cards são legíveis sem scroll horizontal
5. Commit: `fix: polish landing page for mobile viewport`

### Task 9: Normalizar microcopy e documentar evoluções
**Objetivo:** Remover emojis excessivos, documentar mudanças do design system.

**Files:**
- Modify: `src/views/auth/Login.tsx` (remover emojis de toasts)
- Modify: `src/views/auth/Signup.tsx` (remover emojis de toasts)
- Modify: `src/views/onboarding/steps/Step3Requirements.tsx` (remover emoji "🎉")
- Modify: `docs/CONTENT_GUIDELINES.md` (se necessário)
- Modify: `AGENTS.md` (documentar convenções novas)

**Steps:**
1. Remover emojis de toasts em Login, Signup e Step3
2. Revisar outros toasts/notificações no app e normalizar
3. Atualizar CONTENT_GUIDELINES.md se necessário
4. Atualizar AGENTS.md com novas convenções descobertas (z-index scale, ResponsiveSurface)
5. Commit: `chore: normalize microcopy and update documentation`

### Task 10: Verificação final
**Objetivo:** Garantir que tudo passa nos quality gates.

**Steps:**
1. Rodar `npm run lint` — deve passar
2. Rodar `npm run test` — deve passar
3. Rodar `npm run build` — deve passar
4. QA manual em 375px: verificar todas as telas modificadas
5. Se encontrar issues, corrigir e re-validar
6. Commit final: `chore: final verification for mobile UX review`
