import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

const PROTECTED_PREFIXES = [
  "/home",
  "/items",
  "/needs",
  "/activity",
  "/requests",
  "/notifications",
  "/profile",
  "/settings",
  "/admin",
];

const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isAuthPath(pathname: string): boolean {
  return AUTH_PAGES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4;
  const padded = pad ? normalized + "=".repeat(4 - pad) : normalized;
  return Buffer.from(padded, "base64").toString("utf8");
}

function hasFreshSessionCookie(cookies: Array<{ name: string; value: string }>): boolean {
  const baseNames = new Set<string>();
  const map = new Map<string, string>();

  for (const c of cookies) {
    map.set(c.name, c.value);
    if (/^sb-.+-auth-token$/.test(c.name)) {
      baseNames.add(c.name);
    } else {
      const match = c.name.match(/^(sb-.+-auth-token)\.\d+$/);
      if (match) baseNames.add(match[1]);
    }
  }

  for (const base of baseNames) {
    let raw = map.get(base);
    if (!raw) {
      const parts: string[] = [];
      for (let i = 0; i < 16; i += 1) {
        const part = map.get(`${base}.${i}`);
        if (part === undefined) break;
        parts.push(part);
      }
      raw = parts.join("");
    }
    if (!raw) continue;

    try {
      const jsonText = raw.startsWith("base64-") ? decodeBase64Url(raw.slice(7)) : raw;
      const parsed = JSON.parse(jsonText) as {
        access_token?: string;
        expires_at?: number;
      };
      if (typeof parsed.expires_at === "number") {
        if (parsed.expires_at > Math.floor(Date.now() / 1000) + 60) {
          return true;
        }
      } else if (typeof parsed.access_token === "string") {
        const payloadPart = parsed.access_token.split(".")[1];
        if (payloadPart) {
          const payload = JSON.parse(decodeBase64Url(payloadPart)) as { exp?: number };
          if (typeof payload.exp === "number" && payload.exp > Math.floor(Date.now() / 1000) + 60) {
            return true;
          }
        }
      }
    } catch {
      return false;
    }
  }

  return false;
}

export async function proxy(request: NextRequest) {
  const config = getSupabaseConfig();
  if (!config) {
    return NextResponse.next({ request });
  }

  const { pathname, search } = request.nextUrl;
  const allCookies = request.cookies.getAll();
  const hasSupabaseAuthCookie = allCookies.some((c) => c.name.startsWith("sb-"));

  if (!hasSupabaseAuthCookie) {
    if (isProtectedPath(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next({ request });
  }

  // Skip redundant Auth network call when token is not close to expiry; RSC verifies via getClaims().
  if (!isAuthPath(pathname) && hasFreshSessionCookie(allCookies)) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Must run immediately after createServerClient so Supabase SSR can sync session cookies.
  const { data, error } = await supabase.auth.getClaims();
  const hasValidSession = Boolean(!error && data?.claims?.sub);

  if (isProtectedPath(pathname) && !hasValidSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPath(pathname) && hasValidSession) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
