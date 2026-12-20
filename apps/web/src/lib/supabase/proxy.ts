import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";
import { getSupabasePublicEnv, hasSupabasePublicEnv } from "./env";

const PROTECTED_PREFIXES = ["/vault"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Pure route-decision helper for Next.js 16 proxy.ts (easily unit-tested).
 * Returns a redirect path string or null if the request should continue.
 */
export function resolveAuthRedirect(
  pathname: string,
  isAuthenticated: boolean,
): string | null {
  if (!isAuthenticated && isProtectedPath(pathname)) {
    const nextParam = encodeURIComponent(pathname);
    return `/login?next=${nextParam}`;
  }

  if (isAuthenticated && pathname === "/login") {
    return "/vault";
  }

  return null;
}

export async function updateSupabaseSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!hasSupabasePublicEnv()) {
    return response;
  }

  const { url, anonKey } = getSupabasePublicEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        response = NextResponse.next({ request });

        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const redirectTarget = resolveAuthRedirect(
    request.nextUrl.pathname,
    Boolean(user),
  );

  if (redirectTarget) {
    const redirectUrl = new URL(redirectTarget, request.url);
    const redirectResponse = NextResponse.redirect(redirectUrl);

    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }

    return redirectResponse;
  }

  return response;
}
