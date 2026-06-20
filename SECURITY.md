# Security posture

Bantay handles compliance data for regulated businesses, so security is a first-class
acceptance criterion — not an afterthought. This documents what is in place and how to
keep it that way.

## HTTP response headers → target: A+ on https://securityheaders.com

Static headers are set in [`next.config.ts`](./next.config.ts); the per-request CSP is set
in [`src/proxy.ts`](./src/proxy.ts).

| Header | Value | Where |
|---|---|---|
| `Content-Security-Policy` | `default-src 'self'`; **nonce-based** `script-src 'self' 'nonce-…' 'strict-dynamic'`; `object-src 'none'`; `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`; `upgrade-insecure-requests` | `proxy.ts` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | `next.config.ts` |
| `X-Frame-Options` | `DENY` | `next.config.ts` |
| `X-Content-Type-Options` | `nosniff` | `next.config.ts` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | `next.config.ts` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(self), browsing-topics=()` | `next.config.ts` |
| `Cross-Origin-Opener-Policy` | `same-origin` | `next.config.ts` |
| `X-Permitted-Cross-Domain-Policies` | `none` | `next.config.ts` |
| `X-Powered-By` | *removed* (`poweredByHeader: false`) | `next.config.ts` |

### Why nonce-based CSP

`script-src` carries no `'unsafe-inline'` and no host allowlist — only a fresh per-request
nonce plus `'strict-dynamic'`. This blocks injected/inline `<script>` execution (the main
XSS vector). The nonce is generated in `proxy.ts`, attached to the request headers so
Next.js stamps it onto its own script/style tags during SSR, and mirrored on the response.
This forces dynamic rendering — acceptable for an authenticated B2B app.

> `style-src` keeps `'unsafe-inline'` to accommodate runtime style injection from UI
> primitives. Style injection is a far lower-severity vector than script injection; revisit
> if/when all inline styles are eliminated.

## Authentication & authorization

- **Supabase Auth** with cookie sessions (`@supabase/ssr`). `proxy.ts` calls
  `getUser()` on every request to validate/refresh the token and redirects unauthenticated
  users away from protected routes.
- **Tenant isolation is enforced twice:**
  1. **Row Level Security** (DB-level) — every table has a policy keyed on
     `owner_user_id = auth.uid()`, so the database itself refuses cross-tenant reads/writes
     even if app code has a bug. See `supabase/migrations/0001_init.sql`.
  2. **App-level** — `requireAgency()` runs inside every Server Action/query and scopes
     access to the caller's `agency_id`. The proxy matcher is defense-in-depth only; per
     Next 16 docs a matcher change can silently drop coverage, so actions never trust it
     alone.
- Mutations verify ownership explicitly (e.g. credential create checks the guard belongs to
  the agency) in addition to RLS.

### Roles & superadmin

- `public.profiles.role` (`platform_role` = `user` | `superadmin`) is the platform role.
- **No self-escalation**: the only write policy on `profiles` requires `is_superadmin()`, so a
  normal user cannot modify their own `role`. App code (`requireAgency`) only *reads* the role,
  never writes it, and **fail-safes** any unknown value to `user`.
- **Superadmin bypass**: `public.is_superadmin()` is `SECURITY DEFINER` (runs as the
  RLS-exempt owner, so it cannot recurse through `profiles` RLS) and is OR'd into every
  tenant policy, granting a superadmin cross-tenant access at the DB. ⚠️ Do **not** add
  `FORCE ROW LEVEL SECURITY` to `profiles` or re-own `is_superadmin()` to a non-owner role —
  either would reintroduce policy recursion.
- **Definer hardening**: `is_superadmin()` and `handle_new_user()` both set `search_path = ''`
  with fully schema-qualified names; the signup trigger isolates each insert in its own
  exception block so a provisioning failure can never abort signup.
- **No lockout**: the superadmin allowlist email auto-promotes on signup; existing users are
  promoted by migration `0003`; and an operator can always break-glass via the service role
  (see README).

## Input handling & data access

- All Server Action input is validated with **Zod** before it touches the database.
- Data access goes through `@supabase/supabase-js` (PostgREST) — **parameterized**, no
  hand-built SQL strings.
- Open-redirect protection on the post-login `next` param (relative paths only).
- No secrets in the client bundle — only `NEXT_PUBLIC_*` values reach the browser. The
  `SUPABASE_SERVICE_ROLE_KEY` is used **only** by the offline `pnpm db:seed` script and must
  never be referenced in app code or exposed to the client.

## Operational checklist

- [ ] Keep the service-role key out of app/runtime code (seed script only).
- [ ] Verify RLS is enabled on every table (the migration does this) before going live.
- [ ] Keep dependencies patched (`pnpm audit`).
- [ ] Re-run https://securityheaders.com after any change to `proxy.ts` / `next.config.ts`.
- [ ] Verify the CSP has no `'unsafe-eval'` in production (`'unsafe-eval'` is dev-only).
