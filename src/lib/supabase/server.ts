import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Profile } from "@/types/database";
import { getSupabaseConfig } from "./config";

export async function createClient(): Promise<SupabaseClient | null> {
  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Cookie writes happen in proxy.ts during RSC render.
        }
      },
    },
  });
}

export interface AuthSessionUser {
  id: string;
  email?: string;
}

export interface AuthContext {
  configured: boolean;
  supabase: SupabaseClient | null;
  user: AuthSessionUser | null;
  profile: Profile | null;
  unreadCount: number;
}

export const getAuthContext = cache(async (): Promise<AuthContext> => {
  const config = getSupabaseConfig();
  if (!config) {
    return {
      configured: false,
      supabase: null,
      user: null,
      profile: null,
      unreadCount: 0,
    };
  }

  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return allCookies;
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Cookie writes happen in proxy.ts during RSC render.
        }
      },
    },
  });

  const hasSupabaseAuthCookie = allCookies.some((c) => c.name.startsWith("sb-"));
  if (!hasSupabaseAuthCookie) {
    return {
      configured: true,
      supabase,
      user: null,
      profile: null,
      unreadCount: 0,
    };
  }

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = !claimsError ? claimsData?.claims?.sub : undefined;
  const userEmail =
    !claimsError && typeof claimsData?.claims?.email === "string"
      ? claimsData.claims.email
      : undefined;

  if (!userId) {
    return {
      configured: true,
      supabase,
      user: null,
      profile: null,
      unreadCount: 0,
    };
  }

  const [profileRes, unreadRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false),
  ]);

  return {
    configured: true,
    supabase,
    user: { id: userId, email: userEmail },
    profile: (profileRes.data as Profile | null) ?? null,
    unreadCount: unreadRes.count ?? 0,
  };
});

export async function requireAuthenticatedContext(nextPath?: string): Promise<{
  supabase: SupabaseClient;
  user: AuthSessionUser;
  profile: Profile;
  unreadCount: number;
}> {
  const ctx = await getAuthContext();
  if (!ctx.configured || !ctx.supabase) {
    redirect("/login?setup=missing");
  }

  if (!ctx.user) {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${query}`);
  }

  if (!ctx.profile) {
    redirect("/login?error=profile_missing");
  }

  return {
    supabase: ctx.supabase,
    user: ctx.user,
    profile: ctx.profile,
    unreadCount: ctx.unreadCount,
  };
}

export async function requireAdminContext(): Promise<{
  supabase: SupabaseClient;
  user: AuthSessionUser;
  profile: Profile;
  unreadCount: number;
}> {
  const ctx = await requireAuthenticatedContext("/admin");
  if (ctx.profile.role !== "ADMIN" || ctx.profile.is_suspended) {
    redirect("/?error=forbidden");
  }
  return ctx;
}
