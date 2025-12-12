import { Skeleton } from "@/components/ui/skeleton";

export default function TodayLoading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">
        <header className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-10 w-32 rounded-full" />
        </header>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-48 w-full rounded-3xl lg:col-span-2" />
          <Skeleton className="h-48 w-full rounded-3xl" />
        </section>

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...Array(4)].map((_, index) => (
            <Skeleton key={`kpi-${index}`} className="h-24 w-full rounded-2xl" />
          ))}
        </section>

        <section className="-mx-4 px-4 lg:mx-0 lg:px-0">
          <Skeleton className="h-32 w-full rounded-[32px]" />
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 w-full rounded-3xl lg:col-span-2" />
          <div className="space-y-3">
            {[...Array(4)].map((_, index) => (
              <Skeleton key={`feed-${index}`} className="h-14 w-full rounded-2xl" />
            ))}
          </div>
        </section>
      </div>
  );
}
