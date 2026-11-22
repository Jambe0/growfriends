import { AppHeader } from "@/components/layout/app-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Alert } from "@/components/ui/alert";
import { getUnreadNotificationCount } from "@/lib/data/queries";
import { requireAuthenticatedContext } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { supabase, user, profile } = await requireAuthenticatedContext();
  const unreadCount = await getUnreadNotificationCount(supabase, user.id);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F2]">
      <AppHeader profile={profile} initialUnreadCount={unreadCount} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12">
        {profile.is_suspended ? (
          <Alert variant="error" title="Akun ditangguhkan sementara" className="mb-6">
            {profile.suspended_reason
              ? `Catatan moderator: ${profile.suspended_reason}. Anda tetap dapat memeriksa riwayat transaksi, tetapi pembuatan barang dan permintaan baru dinonaktifkan.`
              : "Hubungi administrator kampus untuk informasi status akun Anda."}
          </Alert>
        ) : null}
        {children}
      </main>
      <footer className="hidden border-t border-[#D4DDD6] bg-white py-4 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 text-xs text-[#4A5D52]">
          <span className="font-medium">GrowFriends</span>
          <span>Komunitas berbagi mahasiswa</span>
        </div>
      </footer>
      <MobileBottomNav />
    </div>
  );
}
