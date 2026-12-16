import { Skeleton } from "../Feedback";

/** Static shell shown while the demo data loads from localStorage (and in the prerendered HTML). */
export function BootSkeleton() {
  return (
    <div className="flex min-h-dvh" role="status" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="hidden w-64 shrink-0 border-r border-line px-4 py-6 lg:block">
        <Skeleton className="mb-8 h-8 w-32" />
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      </div>
      <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-6 lg:px-10 lg:pt-10">
        <Skeleton className="mb-6 h-9 w-56" />
        <div className="grid grid-cols-4 gap-3 lg:grid-cols-12 lg:gap-4">
          <Skeleton className="col-span-4 h-72 rounded-lg lg:col-span-6" />
          <Skeleton className="col-span-2 h-34 rounded-lg lg:col-span-3 lg:h-72" />
          <Skeleton className="col-span-2 h-34 rounded-lg lg:col-span-3 lg:h-72" />
          <Skeleton className="col-span-4 h-40 rounded-lg lg:col-span-6" />
          <Skeleton className="col-span-4 h-40 rounded-lg lg:col-span-6" />
        </div>
      </div>
    </div>
  );
}
