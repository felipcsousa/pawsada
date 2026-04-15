# Managed × Simplified Coexistence Rules

## Fonte de Verdade

A operacionalização do modo de hospedagem é controlada por `hotel_wings.capacity_control`:

| `capacity_control` |Modo|Descrição|
|---|---|---|
|`true`|Managed (gerenciado)|Controla ocupação por ala, respeita `max_pets`, valida disponibilidade por data|
|`false`|Simplified (simplificado)|Sem limite de capacidade, apenas bloqueios de período|

`hotels.capacity_mode` (coluna no banco) é um campo **legado/informativo** — não é lido em runtime pela aplicação.

## Modelo de Modo do Hotel

Um hotel pode ter alas em três estados (`src/domains/wings/modeSummary.ts`):

```typescript
type HotelWingModeSummary = "all_managed" | "all_simplified" | "mixed";
```

| Estado|Descrição|Impacto|
|---|---|---|
|`all_managed`|Todas as alas com `capacity_control=true`|Fluxo normal, alocação automática, métricas de ocupação visíveis|
|`all_simplified`|Todas as alas com `capacity_control=false`|Seleção explícita obrigatória, bloqueios de período ainda aplicam|
|`mixed`|Mix de ambos|`requireExplicitSelection=true` para alas simplificadas, managed Wings são usadas para alocação automática quando possível|

## Regras de Negócio por Fluxo

### Criação de Reserva (pública e interna)

- **determinateAllocation** (`src/lib/reservations/newReservationHelpers.ts`):
  - Alas managed: valida `max_pets`, disponibilidade por noite, bloqueios
  - Alas simplified: **ignora** `max_pets`, apenas verifica `blocked_periods`
  - Alocação automática só ocorre em alas managed (simplified Wings nunca são auto-selecionadas)

- **requireExplicitSelection** é ativado quando:
  1. Existe ao menos uma ala simplified (`capacity_control=false`)
  2. **OU** existe diferença de preço detectada pelo fingerprint (`src/lib/reservations/pricingFingerprint.ts`)

- Fingerprint de preço considera: `pricing_strategy`, `base_daily_rate`, `price_per_pet`, `additional_pet_rate`, `pricing_tiers` (ordenados), `special_rates` (ordenados)

### Disponibilidade Pública (`app/hotel/[slug]/page.tsx`)

- Consulta via RPC `get_hotel_availability` (`supabase/migrations/20260418090000_add_public_availability_rpc.sql`)
- Retorna apenas: `wing_id`, `check_in_date`, `check_out_date`, `pet_count`, `status`, `hold_expires_at`
- **Nunca expõe** PII de tutores

### Dashboard (`src/views/app/TodayDashboard.tsx`)

- Métricas de ocupação (`OccupancyChart`) são **ocultadas** quando todas as alas são simplified
- Mostra placeholder "Modo Simplificado" quando `isAllSimplifiedMode=true`

### Check-out / Status de Estadia (`src/lib/reservations/checkoutValidation.ts`)

- Validação de `stayStatus` (check-in, check-out, etc.) é **independente** do modo da ala
- Regras de transição de estado (`stayStatusMachine`) se aplicam igualmente

## Antigas Inconsistências Corrigidas

| Problema|Correção|
|---|---|
|Página pública lia `hotel_reservations` sem policy pública|RPC segura expõe snapshot mínimo sem PII|
|`requireExplicitSelection=true` ainda caía em auto-alocação|Retorna `WING_SELECTION_REQUIRED` até usuário selecionar ala|
|Fingerprint de preço ignorava `pricing_tiers` e `special_rates`|`wingPricingFingerprint` agora inclui todos os fatores|
|`hotels.capacity_mode` existir sem uso em runtime|`getWingModeSummary` centraliza inferência por `capacity_control` da ala|

## Matriz de Testes por Perfil

| Cenário|Testes|
|---|---|
|`all_managed`|Alocação automática, limites de capacidade, métricas de ocupação visíveis|
|`all_simplified`|Seleção explícita, bloqueios ainda funcionam, occupancy escondida|
|`mixed`|Managed Wings para auto-alocação, simplified para seleção, fingerprint de preço|
