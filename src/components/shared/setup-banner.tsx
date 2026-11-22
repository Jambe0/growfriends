import { Database } from "lucide-react";

export function SetupBanner() {
  return (
    <div
      role="status"
      className="rounded-lg border border-[#E7C8B0] bg-[#FDF3EB] px-4 py-3 text-xs text-[#6B2E08]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Database className="h-4 w-4 shrink-0 text-[#9E4710]" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Mode Pratinjau Lokal:</strong> Hubungkan{" "}
            <code className="rounded bg-white/80 px-1 py-0.5 font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            &amp;{" "}
            <code className="rounded bg-white/80 px-1 py-0.5 font-mono">
              NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            </code>{" "}
            di <code className="rounded bg-white/80 px-1 py-0.5 font-mono">.env.local</code> untuk mengaktifkan database.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#9E4710]">supabase/migrations/</span>
      </div>
    </div>
  );
}
