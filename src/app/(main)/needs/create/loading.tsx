export default function NeedFormLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2 border-b border-[#D9E2DB] pb-4">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-[#E4ECE6]" />
        <div className="h-4 w-72 max-w-full animate-pulse rounded bg-[#E4ECE6]" />
      </div>
      <div className="h-96 animate-pulse rounded-xl border border-[#D9E2DB] bg-white" />
    </div>
  );
}
