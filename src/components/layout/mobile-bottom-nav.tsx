"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Compass, HandHelping, Home, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const MOBILE_TABS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/explore", label: "Katalog", icon: Compass },
  { href: "/items/create", label: "Pasang", icon: PlusCircle },
  { href: "/needs", label: "Kebutuhan", icon: HandHelping },
  { href: "/activity", label: "Aktivitas", icon: Activity },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi cepat seluler"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D4DDD6] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xs md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.href === "/"
              ? pathname === "/" || pathname === "/home"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[52px] flex-col items-center justify-center gap-0.5 border-t-2 px-1 py-1 text-[10px] font-semibold transition-colors",
                active
                  ? "border-[#23533A] bg-[#F4F6F2]/80 text-[#23533A]"
                  : "border-transparent text-[#4A5D52] hover:text-[#1B2A21]",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
