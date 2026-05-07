import { Skeleton } from "@/components/ui/skeleton";

export default function OnboardingLoading() {
  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4 md:p-8">
      <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row w-full max-w-5xl md:min-h-[600px]">
        {/* Sidebar skeleton */}
        <aside className="hidden md:flex md:flex-col md:w-[320px] lg:w-[360px] flex-shrink-0 border-r border-ink-100 p-6 gap-6">
          <Skeleton className="h-6 w-32 rounded-full" />
          <div className="space-y-4 mt-4">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-28 rounded-full" />
                  <Skeleton className="h-3 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Content skeleton */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-10">
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="space-y-3">
              <Skeleton className="h-8 w-64 rounded-full" />
              <Skeleton className="h-4 w-80 rounded-full" />
            </div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((field) => (
                <div key={field} className="space-y-2">
                  <Skeleton className="h-4 w-24 rounded-full" />
                  <Skeleton className="h-12 w-full rounded-xl" />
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
    </div>
  );
}
