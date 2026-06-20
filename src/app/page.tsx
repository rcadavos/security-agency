import Link from "next/link";
import {
  ShieldCheck,
  BellRing,
  ClipboardList,
  ReceiptText,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: BellRing,
    title: "License & cert expiry alerts",
    body: "Track LISG, NBI, police clearance, drug & neuro tests, and training certs. Get flagged at 30, 7, and 1 day before expiry — never lose a contract to a lapsed license again.",
  },
  {
    icon: ClipboardList,
    title: "Duty Detail Orders",
    body: "Per-client deployment orders plus an internal pool for relievers, HQ, and training. Know who is posted where, on what shift.",
  },
  {
    icon: ReceiptText,
    title: "Payroll prep & client SOA",
    body: "DOLE-aware timesheets and auto-generated per-client Statements of Account — built for how PH agencies actually bill. (Coming soon.)",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4">
        <span className="flex items-center gap-2 font-bold tracking-tight">
          <ShieldCheck className="size-6 text-primary" aria-hidden />
          Bantay
        </span>
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link
            href="/sign-in"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className={cn(buttonVariants({ size: "sm" }), "rounded-full")}
          >
            Get started
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
              Compliance-first · built for the Philippines
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
              Keep every guard compliant, every contract safe.
            </h1>
            <p className="mt-4 text-lg text-muted-foreground text-pretty">
              Bantay tracks the licenses, clearances, and certifications your
              security agency is required to keep current — and warns you before
              they expire.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/sign-up"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "w-full rounded-full sm:w-auto",
                )}
              >
                Start free
              </Link>
              <Link
                href="/sign-in"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full rounded-full shadow-soft sm:w-auto",
                )}
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>

        <section
          aria-label="Features"
          className="mx-auto grid w-full max-w-6xl gap-4 px-4 pb-20 md:grid-cols-3"
        >
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-lg border bg-card p-6 shadow-soft">

              <Icon className="size-6 text-primary" aria-hidden />
              <h2 className="mt-3 text-lg font-bold tracking-tight">{title}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>

      {/* Binance signature: a light footer closes the dark page. */}
      <footer className="border-t border-[#eaecef] bg-[#fafafa]">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 text-sm text-[#474d57]">
          © {new Date().getFullYear()} Bantay. Security agency management for the
          Philippines.
        </div>
      </footer>
    </div>
  );
}
