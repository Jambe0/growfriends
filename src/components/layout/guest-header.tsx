"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, HandHelping, Home } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

const GUEST_NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/explore", label: "Katalog", icon: Compass },
  { href: "/needs", label: "Kebutuhan", icon: HandHelping },
];

export function GuestHeader() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9E2DB] bg-[#F4F6F2]">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16 md:gap-4">
        <div className="flex h-full items-center gap-6">
          <BrandLogo href="/" size="md" />
          <nav aria-label="Navigasi katalog publik" className="hidden h-full items-stretch gap-1 md:flex">
            {GUEST_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors",
                    active
                      ? "border-[#2B6244] text-[#1E2E25]"
                      : "border-transparent text-[#4E6156] hover:text-[#1E2E25]",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button variant="ghost" size="sm" className="px-2.5 sm:min-h-10 sm:px-3.5 sm:text-sm" asChild>
            <Link href="/login">Masuk</Link>
          </Button>
          <Button size="sm" className="px-3 sm:min-h-10 sm:px-4 sm:text-sm" asChild>
            <Link href="/register">Daftar</Link>
          </Button>
        </div>
      </div>

      <nav
        aria-label="Navigasi seluler publik"
        className="grid grid-cols-3 border-t border-[#E1E8E2] bg-white md:hidden"
      >
        {GUEST_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-9 items-center justify-center gap-1.5 border-b-2 px-2 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "border-[#2B6244] bg-[#F4F6F2]/70 text-[#1E2E25]"
                  : "border-transparent text-[#4E6156] hover:text-[#1E2E25]",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
