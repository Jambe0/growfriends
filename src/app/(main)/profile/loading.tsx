export default function ProfileLoading() {
  return (
    <div className="space-y-6">
      <div className="h-32 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
      <div className="h-12 w-full max-w-xl animate-pulse rounded-xl bg-[#E4ECE6]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-[#D9E2DB] bg-white">
            <div className="aspect-[4/3] animate-pulse bg-[#ECF1EC]" />
            <div className="space-y-2.5 p-4">
              <div className="h-4 w-24 animate-pulse rounded bg-[#E4ECE6]" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-[#E4ECE6]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
