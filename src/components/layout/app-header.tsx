"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Compass,
  HandHelping,
  Home,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useRealtimeUnreadCount } from "@/hooks/use-realtime-notifications";
import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils/cn";
import type { Profile } from "@/types/database";

interface AppHeaderProps {
  profile: Profile;
  initialUnreadCount: number;
}

const NAV_ITEMS = [
  { href: "/home", label: "Beranda", icon: Home },
  { href: "/explore", label: "Katalog", icon: Compass },
  { href: "/needs", label: "Kebutuhan", icon: HandHelping },
  { href: "/activity", label: "Aktivitas", icon: Activity },
];

export function AppHeader({ profile, initialUnreadCount }: AppHeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const unreadCount = useRealtimeUnreadCount(profile.id, initialUnreadCount);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4DDD6] bg-[#F4F6F2]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex h-full items-center gap-6">
          <BrandLogo href="/home" size="md" />
          <nav aria-label="Navigasi utama" className="hidden h-full items-stretch gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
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
                      ? "border-[#23533A] text-[#1B2A21]"
                      : "border-transparent text-[#4A5D52] hover:text-[#1B2A21]",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
            {profile.role === "ADMIN" ? (
              <Link
                href="/admin"
                aria-current={isActive("/admin") ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors",
                  isActive("/admin")
                    ? "border-[#23533A] text-[#1B2A21]"
                    : "border-transparent text-[#4A5D52] hover:text-[#1B2A21]",
                )}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/items/create">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Pasang Barang
            </Link>
          </Button>

          <Link
            href="/notifications"
            aria-label={
              unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi"
            }
            className={cn(
              "relative inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors",
              isActive("/notifications")
                ? "border-[#23533A] bg-[#E6EFE8] text-[#1B412D]"
                : "border-[#D4DDD6] bg-white text-[#4A5D52] hover:border-[#1B2A21] hover:text-[#1B2A21]",
            )}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-md bg-[#B3531B] px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/profile"
            aria-label={`Profil ${profile.full_name}`}
            className={cn(
              "hidden items-center gap-2 rounded-lg border px-2.5 py-1 transition-colors md:inline-flex",
              isActive("/profile")
                ? "border-[#2B6244] bg-[#E6F0E8]"
                : "border-[#D9E2DB] bg-white hover:border-[#1E2E25]",
            )}
          >
            <UserAvatar name={profile.full_name} src={profile.avatar_url} size="sm" />
            <div className="max-w-[116px] text-left">
              <p className="truncate text-xs font-bold text-[#1E2E25]">
                {profile.full_name.split(" ")[0]}
              </p>
              <p className="truncate text-[11px] text-[#4E6156]">
                {profile.study_program}
              </p>
            </div>
          </Link>

          <form action={logoutAction} className="hidden md:block">
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              aria-label="Keluar dari akun"
              title="Keluar"
              className="h-10 w-10"
            >
              <LogOut className="h-4 w-4 text-[#4A5D52]" aria-hidden="true" />
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#B8C7BC] bg-white text-[#1B2A21] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#D4DDD6] bg-white px-4 py-4 md:hidden"
        >
          <div className="mb-3 flex items-center gap-3 rounded-lg border border-[#D4DDD6] bg-[#F4F6F2] p-3">
            <UserAvatar name={profile.full_name} src={profile.avatar_url} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#1B2A21]">{profile.full_name}</p>
              <p className="truncate text-xs text-[#4E6156]">
                {profile.faculty} &middot; {profile.study_program}
              </p>
            </div>
          </div>

          <nav aria-label="Menu seluler" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-semibold",
                    isActive(item.href)
                      ? "bg-[#E6EFE8] text-[#1B412D]"
                      : "text-[#1B2A21] hover:bg-[#F4F6F2]",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/items/create"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-semibold text-[#23533A] hover:bg-[#E6EFE8]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Pasang Barang
            </Link>
            <Link
              href="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-semibold",
                isActive("/profile")
                  ? "bg-[#E6EFE8] text-[#1B412D]"
                  : "text-[#1B2A21] hover:bg-[#F4F6F2]",
              )}
            >
              <User className="h-4 w-4" aria-hidden="true" />
              Profil & Privasi
            </Link>
            {profile.role === "ADMIN" ? (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-semibold",
                  isActive("/admin")
                    ? "bg-[#E6EFE8] text-[#1B412D]"
                    : "text-[#1B2A21] hover:bg-[#F4F6F2]",
                )}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Moderasi Admin
              </Link>
            ) : null}
            <form action={logoutAction} className="mt-2 border-t border-[#D4DDD6] pt-2">
              <button
                type="submit"
                className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 text-left text-sm font-semibold text-[#A62218] hover:bg-[#FEF2F1]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar Akun
              </button>
            </form>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
