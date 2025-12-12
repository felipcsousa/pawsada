import { Skeleton } from "@/components/ui/skeleton";

export default function CalendarLoading() {
  const dayBlocks = Array.from({ length: 28 });
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-5 w-48 rounded-full" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-32 rounded-full" />
          <Skeleton className="h-10 w-32 rounded-full" />
          <Skeleton className="h-10 w-12 rounded-full" />
        </div>
      </header>

      <div className="grid grid-cols-7 gap-2 text-xs font-semibold uppercase tracking-wide">
        {["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map((label) => (
          <Skeleton key={label} className="h-5 w-full rounded-full" />
        ))}
      </div>

      <div className="grid grid-cols-7 gap-3">
        {dayBlocks.map((_, index) => (
          <Skeleton key={`calendar-day-${index}`} className="h-16 w-full rounded-2xl" />
        ))}
      </div>

      <section className="space-y-3">
        <Skeleton className="h-5 w-32 rounded-full" />
        {[...Array(3)].map((_, index) => (
          <Skeleton key={`calendar-event-${index}`} className="h-12 w-full rounded-2xl" />
        ))}
      </section>
    </div>
  );
}
