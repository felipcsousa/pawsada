import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  envAppHost,
  envMarketingHost,
  fallbackMarketingHostFromApp,
  isAppAreaPath,
  isProtectedPath,
} from "@/domains/platform";
import { createMiddlewareClient } from "@/integrations/supabase/middlewareClient";

const appHost = envAppHost;
const marketingHost = envMarketingHost;

function addSecurityHeaders(response: NextResponse): NextResponse {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let supabaseOrigin = "";
  try {
    if (supabaseUrl) {
      supabaseOrigin = new URL(supabaseUrl).origin;
    }
  } catch {
    // Ignore invalid URL
  }

  const isDev = process.env.NODE_ENV === "development";
  const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "";
  const cspHeader = `
    default-src 'self';
    script-src 'self' ${isDev ? "'unsafe-eval' " : ""}'unsafe-inline';
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: ${supabaseOrigin} https://*.supabase.co https://*.storage.googleapis.com;
    font-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    block-all-mixed-content;
    upgrade-insecure-requests;
    connect-src 'self' ${supabaseOrigin} https://*.supabase.co ${posthogHost};
  `
    .replace(/\s{2,}/g, " ")
    .trim();

  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), browsing-topics=()");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host");
  const isAppPath = isAppAreaPath(pathname);

  // 1. Domain-based redirects (app <-> marketing)
  //    API routes are never redirected — they must resolve on whatever host
  //    the request lands on (critical for /api/runtime-config).
  const isApiRoute = pathname === "/api" || pathname.startsWith("/api/");

  if (appHost && !isApiRoute) {
    // If accessing app paths from marketing host, redirect to app host
    if (host && host !== appHost && isAppPath) {
      const url = new URL(request.url);
      url.host = appHost;
      return addSecurityHeaders(NextResponse.redirect(url));
    }

    // If accessing non-app paths from app host, redirect to marketing host
    if (host === appHost && !isAppPath) {
      const targetHost = marketingHost || fallbackMarketingHostFromApp(appHost);
      if (targetHost && targetHost !== appHost) {
        const url = new URL(request.url);
        url.host = targetHost;
        return addSecurityHeaders(NextResponse.redirect(url));
      }
    }
  }

  // 2. Auth guard for protected routes
  if (isProtectedPath(pathname)) {
    const { supabase, response } = createMiddlewareClient(request);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const loginUrl = new URL("/auth/login", request.url);
      const pathWithQuery = `${pathname}${request.nextUrl.search}`;
      loginUrl.searchParams.set("next", pathWithQuery);
      return addSecurityHeaders(NextResponse.redirect(loginUrl));
    }

    // User is authenticated, proceed with cookies synced
    return addSecurityHeaders(response);
  }

  return addSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
