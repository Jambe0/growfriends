export default function ItemDetailLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#D9E2DB] pb-3.5">
        <div className="h-4 w-36 animate-pulse rounded bg-[#E4ECE6]" />
        <div className="h-8 w-24 animate-pulse rounded-lg bg-[#E4ECE6]" />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="h-72 animate-pulse rounded-xl border border-[#D9E2DB] bg-[#ECF1EC] sm:h-96" />
          <div className="space-y-4 rounded-xl border border-[#D9E2DB] bg-white p-6">
            <div className="flex gap-2">
              <div className="h-6 w-20 animate-pulse rounded-md bg-[#E4ECE6]" />
              <div className="h-6 w-20 animate-pulse rounded-md bg-[#E4ECE6]" />
            </div>
            <div className="h-7 w-3/4 animate-pulse rounded bg-[#E4ECE6]" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-[#E4ECE6]" />
            <div className="space-y-2 pt-4">
              <div className="h-4 w-full animate-pulse rounded bg-[#E4ECE6]" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-[#E4ECE6]" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-[#E4ECE6]" />
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="h-32 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
          <div className="h-64 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
        </div>
      </div>
    </div>
  );
}
