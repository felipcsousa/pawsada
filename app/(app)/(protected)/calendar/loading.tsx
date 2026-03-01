import { Skeleton } from "@/components/ui/skeleton";

export default function CalendarLoading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-28 pt-6 lg:px-8 lg:py-10">
      {/* Header skeleton */}
      <header data-testid="calendar-loading-header" className="space-y-2">
        <Skeleton className="h-5 w-32 rounded-full" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-40 rounded-full" />
          <Skeleton className="h-10 w-32 rounded-full" />
        </div>
      </header>

      {/* Filters skeleton */}
      <section data-testid="calendar-loading-filters" className="flex gap-2">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </section>

      {/* Main content grid */}
      <section data-testid="calendar-loading-main-content" className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] lg:gap-6">
        {/* Month grid skeleton */}
        <div className="space-y-2">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={`weekday-${i}`} data-testid="calendar-loading-weekday" className="h-5 w-full rounded-full" />
            ))}
          </div>

          {/* 42 day cells (6 rows x 7 cols) */}
          <div className="grid grid-cols-7 gap-1 md:gap-2">
            {Array.from({ length: 42 }).map((_, i) => (
              <Skeleton
                key={`day-${i}`}
                data-testid="calendar-loading-day"
                className="h-16 rounded-xl md:h-20"
              />
            ))}
          </div>
        </div>

        {/* Agenda panel skeleton (desktop only) */}
        <aside data-testid="calendar-loading-agenda" className="hidden lg:block rounded-3xl border border-ink-100 p-4">
          <Skeleton className="h-5 w-32 rounded-full" />
          <div className="mt-4 space-y-3">
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        </aside>
      </section>
    </div>
  );
}
