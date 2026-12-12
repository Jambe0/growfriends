export default function HomeLoading() {
  return (
    <div className="space-y-10">
      <div className="space-y-4 border-b border-[#D9E2DB] pb-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <div className="h-8 w-52 animate-pulse rounded-lg bg-[#E4ECE6]" />
            <div className="h-4 w-80 max-w-full animate-pulse rounded bg-[#E4ECE6]" />
          </div>
          <div className="h-11 w-full animate-pulse rounded-lg bg-[#E4ECE6] md:w-80" />
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-11 w-20 animate-pulse rounded-lg bg-[#E4ECE6]" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white"
          >
            <div className="aspect-square animate-pulse bg-[#ECF1EC] sm:aspect-[4/3]" />
            <div className="space-y-2.5 p-2.5 sm:space-y-3 sm:p-4">
              <div className="h-4 w-20 animate-pulse rounded bg-[#E4ECE6] sm:w-28" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-[#E4ECE6] sm:h-5" />
              <div className="h-3.5 w-1/2 animate-pulse rounded bg-[#E4ECE6] sm:h-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
