import type { NextConfig } from "next";

/**
 * Static security headers applied to every response.
 *
 * The Content-Security-Policy is intentionally NOT set here — it is generated
 * per-request (with a fresh nonce) in `proxy.ts`, which is required for a
 * strict, `unsafe-inline`-free CSP. See:
 *   node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md
 *
 * Together with the proxy CSP these target an A+ grade on
 * https://securityheaders.com.
 */
const securityHeaders = [
  // Force HTTPS for 2 years, incl. subdomains, and allow preload-list inclusion.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Defense-in-depth clickjacking protection (CSP frame-ancestors is primary).
  { key: "X-Frame-Options", value: "DENY" },
  // Block MIME-type sniffing.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Send only the origin on cross-origin navigations.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Lock down powerful browser features. geolocation=self is kept for the
  // upcoming GPS guard check-in feature; everything else is denied.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), browsing-topics=()",
  },
  // Isolate the browsing context (mitigates cross-origin attacks / Spectre).
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Disallow Adobe cross-domain policy files.
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  // Proactively resolve DNS for outbound links.
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  // Never advertise the framework/version.
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
