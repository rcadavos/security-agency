import { requireAgency } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

// Auth + DB happen per-request; never prerender these routes.
export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { agency, email, role } = await requireAgency();
  return (
    <AppShell agencyName={agency.name} email={email} role={role}>
      {children}
    </AppShell>
  );
}
