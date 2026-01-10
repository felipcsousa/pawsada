import { Skeleton } from "@/components/ui/skeleton";

export default function ReservationsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-32 rounded-full" />
          <Skeleton className="h-9 w-40 rounded-full" />
          <Skeleton className="h-4 w-52 rounded-full" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-64 rounded-full" />
          <Skeleton className="hidden h-10 w-28 rounded-xl md:block" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <div className="space-y-4 rounded-3xl border border-ink-100 p-4">
          {[...Array(5)].map((_, index) => (
            <div key={`reservation-card-${index}`} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/5 rounded-full" />
                <Skeleton className="h-3 w-4/5 rounded-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4 rounded-3xl border border-ink-100 p-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-5 w-32 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
          <div className="space-y-3">
            {[...Array(6)].map((_, index) => (
              <Skeleton key={`reservation-detail-${index}`} className="h-3 w-full rounded-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
