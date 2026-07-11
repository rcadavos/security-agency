import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 Proxy (formerly `middleware.ts`). Runs on the Node.js runtime and
 * does two security-critical jobs on every request:
 *
 *  1. Refresh the Supabase auth session (rotates tokens, keeps cookies fresh)
 *     and redirect unauthenticated users away from protected routes.
 *  2. Emit a strict, per-request nonce-based Content-Security-Policy.
 *
 * The CSP nonce is set on BOTH the request headers (so Next.js injects it into
 * its own <script>/<style> tags during SSR) and the response. See:
 *   node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md
 *
 * NOTE: route gating here is defense-in-depth. Every Server Action / query also
 * enforces auth via `requireAgency()` — never rely on the matcher alone.
 */

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/guards",
  "/clients",
  "/posts",
  "/ddo",
  "/incidents",
  "/onboarding",
];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

function buildCsp(nonce: string, isDev: boolean): string {
  // No third-party script origins — pure self + nonce + strict-dynamic.
  // connect-src allows the Supabase Auth/REST/Realtime endpoints.
  const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const csp = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data:;
    font-src 'self';
    connect-src 'self' ${supabaseHost} ${supabaseHost.replace("https://", "wss://")};
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
  `;
  return csp.replace(/\s{2,}/g, " ").trim();
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");

  // Request headers carry the nonce + CSP so Next.js can apply the nonce in SSR
  // (Next parses the Content-Security-Policy request header to extract it).
  //
  // IMPORTANT: never delete `cookie` (or any inbound header) from this override
  // set. Next's request-header override REPLACES the downstream request headers,
  // so a header absent here is dropped from the request entirely — deleting
  // `cookie` would strip the session from Server Components and break auth. The
  // real cause of HTTP 431 on this app was oversized *stale* cookies (left over
  // from a prior auth provider); clear site cookies to resolve it.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          // Recreate the response so refreshed cookies propagate, preserving CSP.
          response = NextResponse.next({ request: { headers: requestHeaders } });
          response.headers.set("Content-Security-Policy", csp);
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: getUser() validates the token with Supabase and refreshes it.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  if (!user && isProtected(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(url);
    // Preserve any refreshed auth cookies on the redirect.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    // All routes except Next internals and static assets, so the CSP is
    // attached to every HTML response.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
