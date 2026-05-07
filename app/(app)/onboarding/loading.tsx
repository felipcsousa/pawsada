import { Skeleton } from "@/components/ui/skeleton";

export default function OnboardingLoading() {
  return (
    <div className="min-h-dvh bg-surface flex flex-col">
      {/* Header skeleton */}
      <header className="sticky top-0 z-30 bg-surface border-b border-ink-200">
        <div className="flex items-center justify-between h-14 px-4 md:px-8 max-w-4xl mx-auto">
          <Skeleton className="h-6 w-20 rounded-full" />
          <div className="flex items-center gap-3">
            {[1, 2, 3].map((step) => (
              <Skeleton key={step} className="h-8 w-8 rounded-full" />
            ))}
          </div>
          <div className="w-20 hidden sm:block" />
        </div>
      </header>

      {/* Content skeleton */}
      <main className="flex-1 flex items-start justify-center px-4 md:px-8 py-6 md:py-8">
        <div className="w-full max-w-2xl space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-64 rounded-full" />
            <Skeleton className="h-4 w-80 rounded-full" />
          </div>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((field) => (
              <div key={field} className="space-y-2">
                <Skeleton className="h-4 w-24 rounded-full" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
          <div className="flex gap-3 justify-end">
            <Skeleton className="h-11 w-28 rounded-full" />
            <Skeleton className="h-11 w-28 rounded-full" />
          </div>
        </div>
      </main>
    </div>
  );
}
