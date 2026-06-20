<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Security Agency Management — Philippines

SaaS for Philippine private-security agencies. Compliance is the wedge: global tools
(Belfry, GuardsPro, Trackforce) don't handle SSS/PhilHealth/Pag-IBIG, 13th-month,
DOLE/PNP-SAGSD reporting, LISG/NBI license-expiry tracking, or per-post SOA billing.

**Hero feature / moat:** license & cert **expiry tracker** with 30/7/1-day alerts.

**Phase 1 modules:** Duty Detail Order (DDO) · license/cert tracker · timesheet →
payroll prep · client billing SOA · incident quick-log.

## Domain terminology

- **Duty Detail Order (DDO)** — the PH security-industry term for the deployment order
  that assigns guards to posts/shifts (what other tools call a "roster" or "assignment").
  Use "Duty Detail Order" / "DDO" in UI, navigation, and code (not "roster").
  - DDOs are **per-client**: one deployment order scoped to a single client's posts.
  - Plus an **Internal** DDO type for agency-internal deployments not billed to a client
    (relievers/floating pool, HQ/office security, admin, training). Model this as a DDO
    with a nullable `client_id` + a `type` of `client` | `internal`.

## Non-functional requirements (treat as acceptance criteria)

- **Mobile-first.** Design for small screens first, scale up. Touch-friendly targets (≥44px).
- **Accessible (WCAG / ARIA).** Semantic HTML, labelled controls, keyboard navigation,
  visible focus, correct ARIA roles/states. Prefer Radix-based shadcn/ui primitives.
- **Secure — no known vulnerabilities.** Server-side authz on every mutation, input
  validation (Zod), parameterized queries (Drizzle), no secrets in client bundles.
- **Hardened HTTP headers — must score A+ on https://securityheaders.com.**
  CSP (nonce-based), HSTS (preload), X-Frame-Options/frame-ancestors, X-Content-Type-Options:
  nosniff, Referrer-Policy, Permissions-Policy. Strip `X-Powered-By`.
- **Fast & scalable.** Server Components by default, minimal client JS, indexed queries,
  stateless app tier, connection-pooled DB. Avoid N+1s.

## Design

Follow **`DESIGN.md`** (Binance-inspired, **dark-first**: near-black canvas `#0b0e11`, `#1e2329`
card surfaces, a single yellow accent `#FCD535` with **black** text on CTAs, hairline `#2b3139`
borders, **flat** surfaces — depth from color-block contrast, not shadows — tight radii, trading
green `#0ecb81` / red `#f6465d`). **Read `DESIGN.md` before writing any UI.** The app is forced
dark (`<html class="dark">`); tokens live in `src/app/globals.css` as CSS variables consumed by
shadcn/ui — Binance radius scale (`--radius-md` 6px buttons · `-lg` 8px inputs/cards · `-xl` 12px
elevated) and a near-flat `shadow-soft` (cards rely on surface + hairline; `shadow-elevated` only
for drawers/popovers). Body type is **Inter** (BinanceNova substitute); **numbers use `font-mono`**
(IBM Plex Mono ≈ BinancePlex). Yellow is reserved for primary CTAs/brand — never for status.
A semantic compliance ramp (`success`/`warning`/`urgent`/`danger`) maps to the expiry tracker's
30/7/1-day windows. (`shadcn/tailwind.css` ships only animations/variants — DESIGN.md governs
color/radius.) Working product name: **Bantay**.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind v4 + shadcn/ui (Base UI primitives)
- **Supabase** end-to-end: Postgres + Auth + data access via `@supabase/supabase-js`
  (PostgREST). No ORM. Schema lives in `supabase/migrations/*.sql`.
- **Supabase Auth** (email+password; cookie sessions via `@supabase/ssr`).
  Tenancy: agency = owner (auth user) via `agencies.owner_user_id`; multi-user via a
  memberships table later.
- **Profiles & roles**: `public.profiles` (1:1 with `auth.users`) holds the **platform
  role** (`platform_role` = `user` | `superadmin`). A `security definer` trigger
  `handle_new_user` provisions the profile **and** agency on signup (and auto-promotes an
  allowlisted email). `requireAgency()` returns the role; a superadmin bypasses tenant
  isolation. Agency-membership roles (owner/admin/staff) are a separate axis for later.
- **Security model**: two layers. (1) **RLS** policies in the SQL migrations isolate
  tenants at the DB (`owner_user_id = auth.uid()`), with a `public.is_superadmin()`
  (security definer) bypass for superadmins. Normal users cannot write `profiles` (no
  self-escalation). (2) App-level `requireAgency()` in `src/lib/auth.ts` resolves the
  agency + role and scopes every Server Action/query — never rely on the proxy matcher
  alone. It surfaces the real PostgREST error code (no generic masking).
- Data conventions: PostgREST returns **snake_case**; query helpers in
  `src/lib/queries.ts` map rows to camelCase domain types the UI consumes. Enum value
  tuples live in `src/lib/constants.ts`; row types in `src/lib/db-types.ts`.
- **Data fetching is hybrid**: RSC fetches initial data (auth + RLS) and passes it as
  `initialData` to client views that use **TanStack Query** (`useQuery`) for caching/
  refetch; `queryFn`s are read Server Actions in `src/lib/server/reads.ts`. Mutations stay
  Server Actions and call `queryClient.invalidateQueries` (keys in `src/lib/query-keys.ts`).
  Tables use **TanStack Table** via the reusable `src/components/data-table.tsx`
  (sort/search/paginate/column-visibility). **Precompute any "now"-relative value
  (status, "expires in N days") server-side** and pass it through — never compute it in a
  client render, or SSR hydration can mismatch at day boundaries.
- Zod for validation; pdfkit (SOA PDFs) and Twilio (SMS) added in later phases
- Deploy on Vercel

## Next.js 16 gotchas (verified against bundled docs)

- **`middleware.ts` is deprecated → renamed to `proxy.ts`.** Export a `proxy` function
  (or default). Only ONE proxy file is allowed — it does both Supabase session refresh
  and per-request nonce CSP. Proxy defaults to the **Node.js runtime**.
- **Nonce-based CSP** is generated in `proxy.ts` per request and requires **dynamic
  rendering**; Next auto-applies the nonce to its own scripts/styles. Read nonce in
  Server Components via `headers().get('x-nonce')`. See
  `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`.
- Always re-check auth/authz inside Server Functions ("use server"), not only in proxy —
  a matcher change can silently drop proxy coverage.

## Definition of done (run on EVERY request)

Before reporting any change complete, run and resolve:
- `pnpm lint` — **must have zero errors.** Always check for and fix lint errors as part of
  every request. (Known acceptable warnings: React-Compiler `incompatible-library`
  advisories for TanStack `useReactTable` — warnings only, not errors.)
- `pnpm typecheck` — zero errors.
- `pnpm build` — succeeds.
