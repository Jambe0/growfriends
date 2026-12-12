"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  ChevronDown,
  Compass,
  HandHelping,
  Home,
  LogOut,
  Plus,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRealtimeUnreadCount } from "@/hooks/use-realtime-notifications";
import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils/cn";
import type { Profile } from "@/types/database";

interface AppHeaderProps {
  profile: Profile;
  initialUnreadCount: number;
}

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/explore", label: "Katalog", icon: Compass },
  { href: "/needs", label: "Kebutuhan", icon: HandHelping },
  { href: "/activity", label: "Aktivitas", icon: Activity },
];

export function AppHeader({ profile, initialUnreadCount }: AppHeaderProps) {
  const pathname = usePathname();
  const [isLoggingOut, startLogout] = useTransition();
  const unreadCount = useRealtimeUnreadCount(profile.id, initialUnreadCount);

  function isActive(href: string) {
    if (href === "/") return pathname === "/" || pathname === "/home";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const accountMenuActive = isActive("/profile") || isActive("/settings") || isActive("/admin");

  function handleLogout() {
    startLogout(async () => {
      await logoutAction();
    });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4DDD6] bg-[#F4F6F2]">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16 md:gap-4">
        <div className="flex h-full items-center gap-6">
          <BrandLogo href="/" size="md" />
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
          <Button asChild size="sm" className="hidden min-h-10 md:inline-flex">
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
              "relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors sm:h-10 sm:w-10",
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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Menu akun ${profile.full_name}`}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-1.5 py-1 text-left transition-colors sm:min-h-10 md:gap-2 md:px-2.5",
                  accountMenuActive
                    ? "border-[#2B6244] bg-[#E6F0E8]"
                    : "border-[#D9E2DB] bg-white hover:border-[#1E2E25]",
                )}
              >
                <UserAvatar name={profile.full_name} src={profile.avatar_url} size="sm" />
                <div className="hidden max-w-[112px] md:block">
                  <p className="truncate text-xs font-bold text-[#1E2E25]">
                    {profile.full_name.split(" ")[0]}
                  </p>
                  <p className="truncate text-[11px] text-[#4E6156]">
                    {profile.study_program}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#4E6156]" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent className="w-64" align="end">
              <DropdownMenuLabel>
                <p className="truncate text-sm font-bold text-[#1E2E25]">{profile.full_name}</p>
                <p className="truncate text-xs font-normal text-[#4E6156]">
                  {profile.university_email}
                </p>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuGroup>
                <DropdownMenuItem
                  asChild
                  className={cn(
                    isActive("/profile") && "bg-[#E6EFE8]/80 font-semibold text-[#1B412D]",
                  )}
                >
                  <Link href="/profile">
                    <User className="h-4 w-4 text-[#4E6156]" aria-hidden="true" />
                    Profil Saya
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem
                  asChild
                  className={cn(
                    isActive("/settings") && "bg-[#E6EFE8]/80 font-semibold text-[#1B412D]",
                  )}
                >
                  <Link href="/settings">
                    <Settings className="h-4 w-4 text-[#4E6156]" aria-hidden="true" />
                    Pengaturan
                  </Link>
                </DropdownMenuItem>

                {profile.role === "ADMIN" ? (
                  <DropdownMenuItem
                    asChild
                    className={cn(
                      isActive("/admin") && "bg-[#E6EFE8]/80 font-semibold text-[#1B412D]",
                    )}
                  >
                    <Link href="/admin">
                      <ShieldCheck className="h-4 w-4 text-[#4E6156]" aria-hidden="true" />
                      Moderasi Admin
                    </Link>
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                disabled={isLoggingOut}
                onSelect={handleLogout}
                className="text-[#A62218] focus:bg-[#FEF2F1] focus:text-[#A62218]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {isLoggingOut ? "Keluar..." : "Keluar"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
