import { Skeleton } from "@/components/ui/skeleton";

export default function ExploreLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <Skeleton className="h-10 w-56" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-80 rounded-xl lg:col-span-3" />
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
