export default function RequestDetailLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#D9E2DB] pb-3.5">
        <div className="h-4 w-36 animate-pulse rounded bg-[#E4ECE6]" />
        <div className="h-8 w-24 animate-pulse rounded-lg bg-[#E4ECE6]" />
      </div>

      <div className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
        <div className="space-y-3 border-b border-[#E6ECE7] bg-[#FAFBF8] p-5">
          <div className="flex gap-2">
            <div className="h-6 w-20 animate-pulse rounded-md bg-[#E4ECE6]" />
            <div className="h-6 w-24 animate-pulse rounded-md bg-[#E4ECE6]" />
          </div>
          <div className="h-7 w-2/3 animate-pulse rounded bg-[#E4ECE6]" />
        </div>
        <div className="grid grid-cols-2 gap-px bg-[#E6ECE7] sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse bg-white p-4" />
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-xl border border-[#D9E2DB] bg-white lg:col-span-7" />
        <div className="space-y-5 lg:col-span-5">
          <div className="h-40 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
          <div className="h-56 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
        </div>
      </div>
    </div>
  );
}
