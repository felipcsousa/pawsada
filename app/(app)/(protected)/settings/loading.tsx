import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">
      {[...Array(2)].map((_, sectionIndex) => (
        <section
          key={`settings-section-${sectionIndex}`}
          className="space-y-6 rounded-3xl border border-ink-100 p-6"
        >
          <Skeleton className="h-5 w-56 rounded-full" />
          {[...Array(3)].map((__, rowIndex) => (
            <div key={`settings-row-${sectionIndex}-${rowIndex}`} className="space-y-2">
              <Skeleton className="h-4 w-32 rounded-full" />
              <Skeleton className="h-12 w-full rounded-2xl" />
            </div>
          ))}
          <div className="flex gap-3">
            <Skeleton className="h-11 w-32 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
        </section>
      ))}
    </div>
  );
}
