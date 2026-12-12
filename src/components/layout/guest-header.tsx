"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, HandHelping, Home } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export function GuestHeader() {
  const pathname = usePathname();

  const isHome = pathname === "/";
  const isExplore = pathname === "/explore" || pathname.startsWith("/explore/");

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9E2DB] bg-[#F4F6F2]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex h-full items-center gap-6">
          <BrandLogo href="/" size="md" />
          <nav aria-label="Navigasi katalog publik" className="hidden h-full items-stretch gap-1 md:flex">
            <Link
              href="/"
              aria-current={isHome ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors",
                isHome
                  ? "border-[#2B6244] text-[#1E2E25]"
                  : "border-transparent text-[#4E6156] hover:text-[#1E2E25]",
              )}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Beranda
            </Link>
            <Link
              href="/explore"
              aria-current={isExplore ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors",
                isExplore
                  ? "border-[#2B6244] text-[#1E2E25]"
                  : "border-transparent text-[#4E6156] hover:text-[#1E2E25]",
              )}
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              Katalog
            </Link>
            <Link
              href="/needs"
              className="inline-flex items-center gap-2 border-b-2 border-transparent px-3 text-sm font-semibold text-[#4E6156] transition-colors hover:text-[#1E2E25]"
            >
              <HandHelping className="h-4 w-4" aria-hidden="true" />
              Kebutuhan
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" className="min-h-11 px-3.5" asChild>
            <Link href="/login">Masuk</Link>
          </Button>
          <Button className="min-h-11 px-4" asChild>
            <Link href="/register">Daftar</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
