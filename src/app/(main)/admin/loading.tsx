export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-[#E4ECE6]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
        ))}
      </div>
      <div className="h-12 w-80 animate-pulse rounded-xl bg-[#E4ECE6]" />
      <div className="h-80 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
    </div>
  );
}
