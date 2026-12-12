import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { SetupBanner } from "@/components/shared/setup-banner";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = isSupabaseConfigured();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBF8]">
      <header className="border-b border-[#E3EAE4] bg-[#FAFBF8]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:h-16 sm:px-6">
          <BrandLogo href="/" size="md" />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-sm font-medium text-[#4E6156] transition-colors hover:text-[#1E2E25]"
          >
            Beranda
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-5 sm:px-6 sm:py-8">
        {!configured ? (
          <div className="mb-6">
            <SetupBanner />
          </div>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-[#DCE6DE] bg-white shadow-xs">
          <div className="grid lg:grid-cols-12">
            <aside className="hidden flex-col items-center justify-center bg-[#F1F4F0] p-8 text-center lg:col-span-5 lg:flex lg:border-r lg:border-[#E3EAE4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/auth-campus.svg"
                alt="Ilustrasi hitam putih meja belajar kampus dengan buku, kalkulator, dan tanaman"
                width={460}
                height={460}
                fetchPriority="high"
                className="aspect-square w-full max-w-[300px] rounded-xl"
              />
              <p className="mt-3 max-w-[240px] text-sm font-medium text-[#2A3F32]">
                Berbagi perlengkapan kuliah antar mahasiswa dalam satu kampus.
              </p>
            </aside>

            <div className="p-5 sm:p-8 lg:col-span-7 lg:p-10">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
