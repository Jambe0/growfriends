"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("GrowFriends error boundary:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FEF2F1] text-[#A62218]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-[#1E2E25]">Gagal memuat halaman</h1>
      <p className="mt-1.5 max-w-sm text-xs text-[#4E6156]">
        Silakan muat ulang halaman atau kembali ke halaman depan.
      </p>
      <div className="mt-5 flex justify-center">
        <Button size="sm" onClick={reset}>
          Muat Ulang
        </Button>
      </div>
    </div>
  );
}
