export default function ProfileLoading() {
  return (
    <div className="space-y-6">
      <div className="h-32 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
      <div className="h-12 w-full max-w-xl animate-pulse rounded-xl bg-[#E4ECE6]" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
            <div className="aspect-square animate-pulse bg-[#ECF1EC] sm:aspect-[4/3]" />
            <div className="space-y-2 p-2.5 sm:space-y-2.5 sm:p-4">
              <div className="h-4 w-20 animate-pulse rounded bg-[#E4ECE6] sm:w-24" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-[#E4ECE6] sm:h-5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
