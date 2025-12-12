import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLoading() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">
      <div className="space-y-4 rounded-3xl border border-ink-100 p-6">
        <Skeleton className="h-12 w-12 rounded-full" />
        <Skeleton className="h-5 w-44 rounded-full" />
        <Skeleton className="h-4 w-32 rounded-full" />
      </div>

      <div className="space-y-6 rounded-3xl border border-ink-100 p-6">
        {[...Array(3)].map((_, index) => (
          <div key={`profile-row-${index}`} className="space-y-2">
            <Skeleton className="h-4 w-32 rounded-full" />
            <Skeleton className="h-10 w-full rounded-2xl" />
          </div>
        ))}
      </div>

      <div className="space-y-4 rounded-3xl border border-ink-100 p-6">
        {[...Array(2)].map((_, index) => (
          <div key={`profile-action-${index}`} className="space-y-2">
            <Skeleton className="h-4 w-24 rounded-full" />
            <Skeleton className="h-12 w-full rounded-2xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
