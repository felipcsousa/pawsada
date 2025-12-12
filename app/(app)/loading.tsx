import { Skeleton } from "@/components/ui/skeleton";

export default function AppAreaLoading() {
  return (
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-10 lg:px-8">
        <div className="flex items-center justify-between gap-6">
          <Skeleton className="h-12 w-32 rounded-full" />
          <Skeleton className="h-10 w-20 rounded-full" />
        </div>
        <Skeleton className="h-48 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[...Array(3)].map((_, index) => (
            <Skeleton key={`app-loading-card-${index}`} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
  );
}
