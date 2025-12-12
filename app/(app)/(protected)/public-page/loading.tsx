import { Skeleton } from "@/components/ui/skeleton";

export default function PublicPageLoading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">
      <Skeleton className="h-64 w-full rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        {[...Array(3)].map((_, index) => (
          <Skeleton key={`public-card-${index}`} className="h-40 w-full rounded-3xl" />
        ))}
      </div>
      <div className="space-y-3 rounded-3xl border border-ink-100 p-6">
        <Skeleton className="h-5 w-40 rounded-full" />
        {[...Array(4)].map((_, index) => (
          <Skeleton key={`public-cta-${index}`} className="h-4 w-full rounded-2xl" />
        ))}
        <Skeleton className="h-12 w-40 rounded-full" />
      </div>
    </div>
  );
}
