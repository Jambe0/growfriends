import { AppHeader } from "@/components/layout/app-header";
import { GuestHeader } from "@/components/layout/guest-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Alert } from "@/components/ui/alert";
import { getAuthContext } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, unreadCount } = await getAuthContext();

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F2]">
      {profile ? (
        <AppHeader profile={profile} initialUnreadCount={unreadCount} />
      ) : (
        <GuestHeader />
      )}

      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-4 sm:px-6 sm:pt-6 ${
          profile ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12" : "pb-10 sm:pb-12"
        }`}
      >
        {profile?.is_suspended ? (
          <Alert variant="error" title="Akun ditangguhkan sementara" className="mb-6">
            {profile.suspended_reason
              ? `Catatan moderator: ${profile.suspended_reason}. Anda tetap dapat memeriksa riwayat transaksi, tetapi pembuatan barang dan permintaan baru dinonaktifkan.`
              : "Hubungi administrator kampus untuk informasi status akun Anda."}
          </Alert>
        ) : null}
        {children}
      </main>

      <footer
        className={`border-t border-[#D4DDD6] bg-white py-4 ${profile ? "hidden md:block" : ""}`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 text-xs text-[#4A5D52] sm:px-6">
          <span className="font-medium">GrowFriends</span>
          <span>Yang kamu butuhkan, mungkin dimiliki temanmu.</span>
        </div>
      </footer>

      {profile ? <MobileBottomNav /> : null}
    </div>
  );
}
