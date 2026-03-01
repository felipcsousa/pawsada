# Calendar MVP (/calendar) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Entregar o `/calendar` MVP com visual mensal, painel/agenda do dia, filtros por ala+status, ações rápidas de operação e experiência mobile prioritária.

**Architecture:** A tela será client-side com React Query, carregando hotel/alas/reservas apenas do mês visível. Um conjunto de utilitários puros monta o modelo da grade mensal e da agenda diária (incluindo filtros e métricas). Em mobile, a agenda do dia abre em `Drawer` (não `Dialog`), com foco em toque, sem overflow horizontal e com ações rápidas acessíveis.

**Tech Stack:** Next.js App Router, React + TypeScript, TanStack Query, date-fns, shadcn/ui + vaul, Supabase client, Jest + Testing Library.

---

## Mobile acceptance criteria (obrigatório)
- Grade mensal sem scroll horizontal em 320px.
- Tap no dia abre agenda em `Drawer` com `max-h-[90vh]`.
- Filtros acessíveis em mobile (chips horizontais com scroll suave).
- Itens da agenda com CTA primário de ação rápida (touch target >= 44px).
- Conteúdo não fica coberto pela bottom nav (respeitar espaçamento inferior do app shell).

### Task 1: Calendar Domain Model (mês + agenda)
**Files:**
- Create: `src/views/app/calendar/types.ts`
- Create: `src/views/app/calendar/utils.ts`
- Test: `src/views/app/calendar/__tests__/utils.test.ts`

**Step 1: Write the failing test**
```ts
import { buildCalendarMonthModel } from "../utils";
import type { ReservationRecord } from "@/lib/supabase/reservations";

const reservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
  id: "res-1",
  hotel_id: "hotel-1",
  wing_id: "wing-a",
  allocation_group_id: null,
  status: "confirmed",
  source: "internal",
  stay_status: "not_arrived",
  check_in_date: "2026-03-10",
  check_out_date: "2026-03-12",
  check_in_window_start: null,
  check_in_window_end: null,
  check_out_window_start: null,
  check_out_window_end: null,
  actual_check_in_at: null,
  actual_check_out_at: null,
  checked_in_by: null,
  checked_out_by: null,
  pet_count: 2,
  absent_pet_count: 0,
  pet_details: [],
  nightly_rate: null,
  total_amount: null,
  final_total_amount: null,
  price_adjustment_reason: null,
  currency: "BRL",
  tutor_name: "Ana",
  tutor_whatsapp: "11999999999",
  tutor_email: null,
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  alert_triggered: false,
  created_at: "2026-03-01T10:00:00Z",
  updated_at: "2026-03-01T10:00:00Z",
  last_status_changed_at: null,
  last_status_note: null,
  last_status_actor: null,
  tutor_id: null,
  ...overrides,
});

describe("buildCalendarMonthModel", () => {
  it("builds 42 grid days and daily counters", () => {
    const model = buildCalendarMonthModel({
      referenceDate: new Date("2026-03-15T12:00:00Z"),
      selectedDateIso: "2026-03-10",
      reservations: [reservation()],
      wingFilter: "all",
      statusFilter: "all",
    });

    expect(model.days).toHaveLength(42);
    expect(model.dayMap["2026-03-10"]?.checkins).toBe(1);
    expect(model.dayMap["2026-03-11"]?.inHousePets).toBe(2);
    expect(model.selectedDayReservations).toHaveLength(1);
  });

  it("applies wing and status filters", () => {
    const model = buildCalendarMonthModel({
      referenceDate: new Date("2026-03-15T12:00:00Z"),
      selectedDateIso: "2026-03-10",
      reservations: [
        reservation(),
        reservation({ id: "res-2", wing_id: "wing-b", status: "owner_contacted" }),
      ],
      wingFilter: "wing-a",
      statusFilter: "confirmed",
    });

    expect(model.selectedDayReservations).toHaveLength(1);
    expect(model.selectedDayReservations[0].id).toBe("res-1");
  });
});
```

**Step 2: Run test to verify it fails**  
Run: `npm run test -- src/views/app/calendar/__tests__/utils.test.ts`  
Expected: FAIL (`buildCalendarMonthModel` not found).

**Step 3: Write minimal implementation**
```ts
// src/views/app/calendar/types.ts
import type { ReservationRecord, ReservationStatus } from "@/lib/supabase/reservations";

export type CalendarStatusFilter = "all" | ReservationStatus;
export type CalendarDayMetrics = {
  isoDate: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  checkins: number;
  checkouts: number;
  inHousePets: number;
  pendingCount: number;
  reservations: ReservationRecord[];
};

export type CalendarMonthModel = {
  days: CalendarDayMetrics[];
  dayMap: Record<string, CalendarDayMetrics>;
  selectedDayReservations: ReservationRecord[];
};
```

```ts
// src/views/app/calendar/utils.ts
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { CalendarMonthModel, CalendarStatusFilter } from "./types";

export function buildCalendarMonthModel(params: {
  referenceDate: Date;
  selectedDateIso: string;
  reservations: ReservationRecord[];
  wingFilter: string | "all";
  statusFilter: CalendarStatusFilter;
}): CalendarMonthModel {
  const monthStart = startOfMonth(params.referenceDate);
  const monthEnd = endOfMonth(params.referenceDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const filtered = params.reservations.filter((r) => {
    if (params.wingFilter !== "all" && r.wing_id !== params.wingFilter) return false;
    if (params.statusFilter !== "all" && r.status !== params.statusFilter) return false;
    return true;
  });

  const dayMap: Record<string, CalendarMonthModel["days"][number]> = {};
  const todayIso = format(new Date(), "yyyy-MM-dd");

  const days = eachDayOfInterval({ start: gridStart, end: gridEnd }).map((date) => {
    const isoDate = format(date, "yyyy-MM-dd");
    const dayReservations = filtered.filter(
      (r) => r.check_in_date <= isoDate && isoDate < r.check_out_date,
    );

    const checkins = filtered.filter((r) => r.check_in_date === isoDate).length;
    const checkouts = filtered.filter((r) => r.check_out_date === isoDate).length;
    const pendingCount = filtered.filter(
      (r) => r.check_in_date <= isoDate && isoDate < r.check_out_date && r.status === "pending_owner_confirmation",
    ).length;
    const inHousePets = dayReservations.reduce((acc, r) => acc + r.pet_count, 0);

    const day = {
      isoDate,
      dayNumber: Number(format(date, "d")),
      isCurrentMonth: isSameMonth(date, params.referenceDate),
      isToday: isoDate === todayIso,
      isSelected: isoDate === params.selectedDateIso,
      checkins,
      checkouts,
      inHousePets,
      pendingCount,
      reservations: dayReservations,
    };

    dayMap[isoDate] = day;
    return day;
  });

  return {
    days,
    dayMap,
    selectedDayReservations: dayMap[params.selectedDateIso]?.reservations ?? [],
  };
}
```

**Step 4: Run test to verify it passes**  
Run: `npm run test -- src/views/app/calendar/__tests__/utils.test.ts`  
Expected: PASS.

**Step 5: Commit**
```bash
git add src/views/app/calendar/types.ts src/views/app/calendar/utils.ts src/views/app/calendar/__tests__/utils.test.ts
git commit -m "feat: add calendar month model utilities"
```

---

### Task 2: Quick Action Rules (agenda diária)
**Files:**
- Create: `src/views/app/calendar/actionRules.ts`
- Test: `src/views/app/calendar/__tests__/actionRules.test.ts`
- Reuse: `src/views/app/reservations/constants.ts`

**Step 1: Write the failing test**
```ts
import { getCalendarQuickAction } from "../actionRules";
import type { ReservationRecord } from "@/lib/supabase/reservations";

const base = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
  // ...mesmo shape mínimo do Task 1
  id: "res-a",
  hotel_id: "hotel-1",
  wing_id: "wing-a",
  allocation_group_id: null,
  status: "confirmed",
  source: "internal",
  stay_status: "not_arrived",
  check_in_date: "2026-03-10",
  check_out_date: "2026-03-12",
  check_in_window_start: null,
  check_in_window_end: null,
  check_out_window_start: null,
  check_out_window_end: null,
  actual_check_in_at: null,
  actual_check_out_at: null,
  checked_in_by: null,
  checked_out_by: null,
  pet_count: 1,
  absent_pet_count: 0,
  pet_details: [],
  nightly_rate: null,
  total_amount: null,
  final_total_amount: null,
  price_adjustment_reason: null,
  currency: "BRL",
  tutor_name: "Ana",
  tutor_whatsapp: "11999999999",
  tutor_email: null,
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  alert_triggered: false,
  created_at: "2026-03-01T10:00:00Z",
  updated_at: "2026-03-01T10:00:00Z",
  last_status_changed_at: null,
  last_status_note: null,
  last_status_actor: null,
  tutor_id: null,
  ...overrides,
});

describe("getCalendarQuickAction", () => {
  it("returns check_in for confirmed + not_arrived", () => {
    const action = getCalendarQuickAction(base(), "2026-03-10");
    expect(action?.kind).toBe("stay");
    expect(action?.stayAction).toBe("check_in");
  });

  it("returns check_out for checked_in", () => {
    const action = getCalendarQuickAction(base({ stay_status: "checked_in" }), "2026-03-10");
    expect(action?.stayAction).toBe("check_out");
  });

  it("returns status action for pending_owner_confirmation", () => {
    const action = getCalendarQuickAction(base({ status: "pending_owner_confirmation" }), "2026-03-10");
    expect(action?.kind).toBe("status");
    expect(action?.statusAction?.target).toBe("owner_contacted");
  });
});
```

**Step 2: Run test to verify it fails**  
Run: `npm run test -- src/views/app/calendar/__tests__/actionRules.test.ts`  
Expected: FAIL (module/function missing).

**Step 3: Write minimal implementation**
```ts
// src/views/app/calendar/actionRules.ts
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { ReservationAction } from "@/views/app/reservations/types";
import { STATUS_ACTIONS } from "@/views/app/reservations/constants";

export type CalendarQuickAction =
  | { kind: "stay"; label: string; stayAction: "check_in" | "check_out" | "no_show" | "revert_no_show" }
  | { kind: "status"; label: string; statusAction: ReservationAction };

export function getCalendarQuickAction(
  reservation: ReservationRecord,
  todayIso: string,
): CalendarQuickAction | null {
  const stay = reservation.stay_status ?? "not_arrived";

  if (reservation.status === "confirmed" && stay === "not_arrived") {
    if (reservation.check_in_date <= todayIso) {
      return { kind: "stay", label: "Fazer check-in", stayAction: "check_in" };
    }
    return { kind: "stay", label: "Fazer check-in", stayAction: "check_in" };
  }

  if (reservation.status === "confirmed" && stay === "checked_in") {
    return { kind: "stay", label: "Fazer check-out", stayAction: "check_out" };
  }

  if (reservation.status === "pending_owner_confirmation") {
    const statusAction = (STATUS_ACTIONS.pending_owner_confirmation ?? []).find(
      (a) => a.target === "owner_contacted",
    );
    return statusAction ? { kind: "status", label: statusAction.label, statusAction } : null;
  }

  if (reservation.status === "owner_contacted") {
    const statusAction = (STATUS_ACTIONS.owner_contacted ?? []).find(
      (a) => a.target === "confirmed",
    );
    return statusAction ? { kind: "status", label: statusAction.label, statusAction } : null;
  }

  return null;
}
```

**Step 4: Run test to verify it passes**  
Run: `npm run test -- src/views/app/calendar/__tests__/actionRules.test.ts`  
Expected: PASS.

**Step 5: Commit**
```bash
git add src/views/app/calendar/actionRules.ts src/views/app/calendar/__tests__/actionRules.test.ts
git commit -m "feat: add calendar quick action rules"
```

---

### Task 3: Month Grid UI (mobile-first)
**Files:**
- Create: `src/views/app/calendar/components/CalendarMonthGrid.tsx`
- Test: `src/views/app/calendar/components/__tests__/CalendarMonthGrid.test.tsx`

**Step 1: Write the failing test**
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalendarMonthGrid } from "../CalendarMonthGrid";

it("renders weekday headers and selects a day", async () => {
  const user = userEvent.setup();
  const onSelectDate = jest.fn();

  render(
    <CalendarMonthGrid
      days={[
        {
          isoDate: "2026-03-10",
          dayNumber: 10,
          isCurrentMonth: true,
          isToday: false,
          isSelected: false,
          checkins: 1,
          checkouts: 0,
          inHousePets: 2,
          pendingCount: 0,
          reservations: [],
        },
      ]}
      onSelectDate={onSelectDate}
    />,
  );

  await user.click(screen.getByRole("button", { name: /10\/03\/2026/i }));
  expect(onSelectDate).toHaveBeenCalledWith("2026-03-10");
});
```

**Step 2: Run test to verify it fails**  
Run: `npm run test -- src/views/app/calendar/components/__tests__/CalendarMonthGrid.test.tsx`  
Expected: FAIL (component missing).

**Step 3: Write minimal implementation**
```tsx
"use client";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { CalendarDayMetrics } from "../types";

export function CalendarMonthGrid({
  days,
  onSelectDate,
}: {
  days: CalendarDayMetrics[];
  onSelectDate: (isoDate: string) => void;
}) {
  const weekday = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];

  return (
    <section className="space-y-2">
      <div className="grid grid-cols-7 gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-500 md:gap-2 md:text-xs">
        {weekday.map((d) => (
          <div key={d} className="text-center">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 md:gap-2">
        {days.map((day) => (
          <button
            key={day.isoDate}
            type="button"
            aria-label={format(parseISO(day.isoDate), "dd/MM/yyyy", { locale: ptBR })}
            onClick={() => onSelectDate(day.isoDate)}
            className={cn(
              "min-h-16 rounded-xl border p-1 text-left md:min-h-20 md:p-2",
              day.isCurrentMonth ? "bg-white border-ink-100" : "bg-ink-50/40 border-ink-100/60 text-ink-400",
              day.isSelected && "border-brand-500 ring-1 ring-brand-300",
              day.isToday && "bg-brand-50",
            )}
          >
            <div className="text-xs font-semibold md:text-sm">{day.dayNumber}</div>
            <div className="mt-1 flex items-center gap-1">
              {day.checkins > 0 && <span className="h-1.5 w-1.5 rounded-full bg-success" />}
              {day.checkouts > 0 && <span className="h-1.5 w-1.5 rounded-full bg-info" />}
              {day.pendingCount > 0 && <span className="h-1.5 w-1.5 rounded-full bg-warning" />}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
```

**Step 4: Run test to verify it passes**  
Run: `npm run test -- src/views/app/calendar/components/__tests__/CalendarMonthGrid.test.tsx`  
Expected: PASS.

**Step 5: Commit**
```bash
git add src/views/app/calendar/components/CalendarMonthGrid.tsx src/views/app/calendar/components/__tests__/CalendarMonthGrid.test.tsx
git commit -m "feat: add mobile-first calendar month grid"
```

---

### Task 4: Day Agenda UI (desktop panel + mobile drawer)
**Files:**
- Create: `src/views/app/calendar/components/CalendarDayAgenda.tsx`
- Test: `src/views/app/calendar/components/__tests__/CalendarDayAgenda.test.tsx`
- Reuse: `src/hooks/use-mobile.tsx`, `src/components/ui/drawer.tsx`

**Step 1: Write the failing test**
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CalendarDayAgenda } from "../CalendarDayAgenda";
import type { ReservationRecord } from "@/lib/supabase/reservations";

jest.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => true }));

const reservation = {
  id: "res-1",
  tutor_name: "Ana",
  check_in_date: "2026-03-10",
  check_out_date: "2026-03-12",
  status: "confirmed",
  stay_status: "not_arrived",
  pet_count: 2,
} as ReservationRecord;

it("opens mobile drawer agenda and triggers quick action", async () => {
  const user = userEvent.setup();
  const onQuickAction = jest.fn();

  render(
    <CalendarDayAgenda
      selectedDateIso="2026-03-10"
      openMobile
      onOpenMobileChange={jest.fn()}
      reservations={[reservation]}
      onOpenDetails={jest.fn()}
      onQuickAction={onQuickAction}
    />,
  );

  await user.click(screen.getByRole("button", { name: /fazer check-in/i }));
  expect(onQuickAction).toHaveBeenCalledWith("res-1");
});
```

**Step 2: Run test to verify it fails**  
Run: `npm run test -- src/views/app/calendar/components/__tests__/CalendarDayAgenda.test.tsx`  
Expected: FAIL (component missing).

**Step 3: Write minimal implementation**
```tsx
"use client";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import { getCalendarQuickAction } from "../actionRules";

export function CalendarDayAgenda(props: {
  selectedDateIso: string;
  openMobile: boolean;
  onOpenMobileChange: (open: boolean) => void;
  reservations: ReservationRecord[];
  onOpenDetails: (reservation: ReservationRecord) => void;
  onQuickAction: (reservationId: string) => void;
}) {
  const isMobile = useIsMobile();
  const title = format(parseISO(props.selectedDateIso), "dd 'de' MMMM", { locale: ptBR });

  const content = (
    <div className="space-y-3">
      {props.reservations.length === 0 ? (
        <p className="text-sm text-ink-500">Sem reservas para este dia.</p>
      ) : (
        props.reservations.map((r) => {
          const quick = getCalendarQuickAction(r, props.selectedDateIso);
          return (
            <article key={r.id} className="rounded-2xl border border-ink-100 p-3">
              <p className="text-sm font-semibold text-ink-900">{r.tutor_name}</p>
              <p className="text-xs text-ink-500">{r.pet_count} pet(s)</p>
              <div className="mt-3 flex gap-2">
                {quick && (
                  <Button className="h-10 rounded-full" onClick={() => props.onQuickAction(r.id)}>
                    {quick.label}
                  </Button>
                )}
                <Button variant="outline" className="h-10 rounded-full" onClick={() => props.onOpenDetails(r)}>
                  Ver detalhes
                </Button>
              </div>
            </article>
          );
        })
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={props.openMobile} onOpenChange={props.onOpenMobileChange}>
        <DrawerContent className="max-h-[90vh] rounded-t-3xl">
          <DrawerHeader className="text-left">
            <DrawerTitle>Agenda de {title}</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">{content}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <aside className="rounded-3xl border border-ink-100 bg-white p-4 lg:p-5">
      <h2 className="text-sm font-semibold text-ink-900">Agenda de {title}</h2>
      <div className="mt-4">{content}</div>
    </aside>
  );
}
```

**Step 4: Run test to verify it passes**  
Run: `npm run test -- src/views/app/calendar/components/__tests__/CalendarDayAgenda.test.tsx`  
Expected: PASS.

**Step 5: Commit**
```bash
git add src/views/app/calendar/components/CalendarDayAgenda.tsx src/views/app/calendar/components/__tests__/CalendarDayAgenda.test.tsx
git commit -m "feat: add responsive calendar day agenda with mobile drawer"
```

---

### Task 5: Integrate `/calendar` page state + queries
**Files:**
- Modify: `src/views/app/Calendar.tsx`
- Test: `src/views/app/__tests__/Calendar.test.tsx`
- Reuse: `src/lib/supabase/hotels.ts`, `src/lib/supabase/wings.ts`, `src/lib/supabase/reservations.ts`, `src/views/app/calendar/utils.ts`

**Step 1: Write the failing test**
```tsx
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

jest.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "user-1" } }) }));
jest.mock("@/lib/supabase/hotels", () => ({ fetchHotelByOwner: jest.fn(async () => ({ id: "hotel-1", capacity_alert_threshold: 80 })) }));
jest.mock("@/lib/supabase/wings", () => ({ fetchWingsByHotel: jest.fn(async () => []) }));
jest.mock("@/lib/supabase/reservations", () => ({ fetchReservations: jest.fn(async () => []) }));

import CalendarPage from "../Calendar";
import { fetchReservations } from "@/lib/supabase/reservations";

it("loads only current month range", async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  render(
    <QueryClientProvider client={qc}>
      <CalendarPage />
    </QueryClientProvider>
  );

  await waitFor(() => {
    expect(fetchReservations).toHaveBeenCalledWith(
      expect.objectContaining({
        hotelId: "hotel-1",
        startDate: expect.stringMatching(/^\d{4}-\d{2}-01$/),
      }),
    );
  });

  expect(screen.getByRole("heading", { name: /Calendário/i })).toBeInTheDocument();
});
```

**Step 2: Run test to verify it fails**  
Run: `npm run test -- src/views/app/__tests__/Calendar.test.tsx`  
Expected: FAIL (ainda está no placeholder).

**Step 3: Write minimal implementation**
```tsx
// src/views/app/Calendar.tsx (estrutura)
const [visibleMonth, setVisibleMonth] = useState(new Date());
const [selectedDateIso, setSelectedDateIso] = useState(format(new Date(), "yyyy-MM-dd"));
const [wingFilter, setWingFilter] = useState<string | "all">("all");
const [statusFilter, setStatusFilter] = useState<CalendarStatusFilter>("all");
const [openMobileAgenda, setOpenMobileAgenda] = useState(false);
const isMobile = useIsMobile();

const monthStartIso = format(startOfMonth(visibleMonth), "yyyy-MM-dd");
const monthEndIso = format(endOfMonth(visibleMonth), "yyyy-MM-dd");

// queries: hotel -> wings -> reservations(current month)
```

```tsx
// render principal (resumo)
<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-28 pt-6 lg:px-8 lg:py-10">
  <CalendarToolbar ... />
  <CalendarFilters ... />
  <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] lg:gap-6">
    <CalendarMonthGrid
      days={model.days}
      onSelectDate={(iso) => {
        setSelectedDateIso(iso);
        if (isMobile) setOpenMobileAgenda(true);
      }}
    />
    <CalendarDayAgenda ... />
  </section>
</main>
```

**Step 4: Run test to verify it passes**  
Run: `npm run test -- src/views/app/__tests__/Calendar.test.tsx`  
Expected: PASS.

**Step 5: Commit**
```bash
git add src/views/app/Calendar.tsx src/views/app/__tests__/Calendar.test.tsx
git commit -m "feat: implement calendar monthly view with day agenda"
```

---

### Task 6: Wire quick actions, dialogs and cache invalidation
**Files:**
- Modify: `src/views/app/Calendar.tsx`
- Reuse: `src/views/app/reservations/StatusChangeDialog.tsx`
- Reuse: `src/views/app/reservations/StayActionDialog.tsx`
- Reuse: `src/views/app/reservations/ReservationDetailsDrawer.tsx`
- Reuse: `src/lib/supabase/reservations.ts`

**Step 1: Write the failing test**
```tsx
it("opens stay dialog when clicking quick check-in", async () => {
  // mock reservation confirmed/not_arrived in selected day
  // render page
  // click "Fazer check-in"
  // expect dialog title "Fazer check-in" visible
});
```

**Step 2: Run test to verify it fails**  
Run: `npm run test -- src/views/app/__tests__/Calendar.test.tsx -t "quick check-in"`  
Expected: FAIL (sem wiring de diálogo/mutation).

**Step 3: Write minimal implementation**
```tsx
// em Calendar.tsx
const [selectedReservation, setSelectedReservation] = useState<ReservationRecord | null>(null);
const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
const [pendingStayAction, setPendingStayAction] = useState<PendingStayAction | null>(null);

const statusMutation = useMutation({
  mutationFn: ({ id, action }: { id: string; action: ReservationAction }) =>
    updateReservationStatus({ id, status: action.target, actorId: user?.id ?? null }),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
    queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
    queryClient.invalidateQueries({ queryKey: ["today:activity"] });
  },
});

const stayMutation = useMutation({
  mutationFn: ({ id, stayStatus }: { id: string; stayStatus: ReservationStayStatus }) =>
    updateReservationStay({ id, stayStatus }),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
    queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
    queryClient.invalidateQueries({ queryKey: ["today:activity"] });
  },
});
```

```tsx
// render dialogs no fim
<StatusChangeDialog ... />
<StayActionDialog ... />
<ReservationDetailsDrawer ... />
```

**Step 4: Run test to verify it passes**  
Run: `npm run test -- src/views/app/__tests__/Calendar.test.tsx -t "quick check-in"`  
Expected: PASS.

**Step 5: Commit**
```bash
git add src/views/app/Calendar.tsx src/views/app/__tests__/Calendar.test.tsx
git commit -m "feat: add calendar quick actions and reservation dialogs"
```

---

### Task 7: Loading skeleton alinhado ao layout final (mobile e desktop)
**Files:**
- Modify: `app/(app)/(protected)/calendar/loading.tsx`
- Test: `app/(app)/(protected)/calendar/loading.test.tsx`

**Step 1: Write the failing test**
```tsx
import { render, screen } from "@testing-library/react";
import CalendarLoading from "./loading";

it("matches calendar hierarchy with month grid and day agenda skeleton", () => {
  render(<CalendarLoading />);
  expect(screen.getByTestId("calendar-loading-header")).toBeInTheDocument();
  expect(screen.getAllByTestId("calendar-loading-day")).toHaveLength(35);
  expect(screen.getByTestId("calendar-loading-agenda")).toBeInTheDocument();
});
```

**Step 2: Run test to verify it fails**  
Run: `npm run test -- app/(app)/(protected)/calendar/loading.test.tsx`  
Expected: FAIL (test ids/layout ainda não existem).

**Step 3: Write minimal implementation**
```tsx
// loading.tsx (estrutura)
<header data-testid="calendar-loading-header">...</header>
<section>filtros skeleton...</section>
<div className="grid grid-cols-7 ...">
  {Array.from({ length: 35 }).map((_, i) => (
    <Skeleton data-testid="calendar-loading-day" key={i} className="h-16 rounded-xl md:h-20" />
  ))}
</div>
<aside data-testid="calendar-loading-agenda">...</aside>
```

**Step 4: Run test to verify it passes**  
Run: `npm run test -- app/(app)/(protected)/calendar/loading.test.tsx`  
Expected: PASS.

**Step 5: Commit**
```bash
git add app/(app)/(protected)/calendar/loading.tsx app/(app)/(protected)/calendar/loading.test.tsx
git commit -m "test: align calendar loading skeleton with final layout"
```

---

### Task 8: Final verification (mobile emphasis) + release commit
**Files:**
- Verify all modified files above
- Optional doc update: `docs/plans/2026-03-01-calendar-mvp.md` (implementation log/checklist)

**Step 1: Run focused test suite**
Run:
- `npm run test -- src/views/app/calendar`
- `npm run test -- src/views/app/__tests__/Calendar.test.tsx`
Expected: PASS.

**Step 2: Run full quality gates**
Run:
- `npm run lint`
- `npm run test`
- `npm run build`
Expected: all PASS.

**Step 3: Mobile manual QA checklist**
- iPhone SE/375px: sem overflow horizontal na grade.
- Tap em dia abre `Drawer` da agenda.
- Ação rápida funciona com diálogo correto.
- Bottom nav não cobre CTAs/itens da agenda.
Expected: OK em todos.

**Step 4: Fix any regressions found**
- Ajustar classes/layout/queries e revalidar os comandos acima.

**Step 5: Commit**
```bash
git add src/views/app app/(app)/(protected)/calendar
git commit -m "feat: deliver calendar mvp with mobile-first daily operations"
```
