import { Skeleton } from "@/components/ui/skeleton";

export default function AccountSettingsLoading() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-4 w-72 rounded-full" />
      </header>

      <section className="grid gap-6 lg:grid-cols-[320px_1fr] items-start">
        <div className="space-y-4 rounded-3xl border border-ink-100 p-5">
          <Skeleton className="h-4 w-20 rounded-full" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32 rounded-full" />
              <Skeleton className="h-3 w-40 rounded-full" />
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-ink-100 p-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40 rounded-full" />
            <Skeleton className="h-3 w-56 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-56 rounded-full" />
            <Skeleton className="h-12 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      </section>
    </div>
  );
}
