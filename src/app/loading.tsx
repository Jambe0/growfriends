export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-[#F7F8F5]">
      <div className="h-16 border-b border-[#D9E2DB] bg-[#F4F6F2]" />
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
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
              <div key={i} className="h-10 w-20 animate-pulse rounded-lg bg-[#E4ECE6]" />
            ))}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white"
            >
              <div className="aspect-[4/3] animate-pulse bg-[#ECF1EC]" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-28 animate-pulse rounded bg-[#E4ECE6]" />
                <div className="h-5 w-4/5 animate-pulse rounded bg-[#E4ECE6]" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-[#E4ECE6]" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
