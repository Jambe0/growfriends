import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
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
          // Called from a Server Component where setting cookies is handled by proxy.ts
        }
      },
    },
  });
}

export interface AuthContext {
  configured: boolean;
  supabase: SupabaseClient | null;
  user: User | null;
  profile: Profile | null;
}

export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      configured: false,
      supabase: null,
      user: null,
      profile: null,
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      configured: true,
      supabase,
      user: null,
      profile: null,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    configured: true,
    supabase,
    user,
    profile: (profile as Profile | null) ?? null,
  };
}

export async function requireAuthenticatedContext(nextPath?: string): Promise<{
  supabase: SupabaseClient;
  user: User;
  profile: Profile;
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
  };
}

export async function requireAdminContext(): Promise<{
  supabase: SupabaseClient;
  user: User;
  profile: Profile;
}> {
  const ctx = await requireAuthenticatedContext("/admin");
  if (ctx.profile.role !== "ADMIN" || ctx.profile.is_suspended) {
    redirect("/home?error=forbidden");
  }
  return ctx;
}
