import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFBF8] px-6 py-16 text-center">
      <BrandLogo size="md" />
      <h1 className="mt-6 text-2xl font-bold text-[#1E2E25] sm:text-3xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-sm text-sm text-[#4E6156]">
        Tautan yang kamu buka sudah tidak tersedia atau alamatnya berubah.
      </p>
      <div className="mt-6 flex justify-center">
        <Button asChild size="sm">
          <Link href="/home">Kembali ke Beranda</Link>
        </Button>
      </div>
    </div>
  );
}
