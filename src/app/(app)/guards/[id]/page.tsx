import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { format, parseISO } from "date-fns";
import { ChevronLeft, Pencil } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getGuardWithCredentials } from "@/lib/queries";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CredentialsTable } from "@/components/credentials-table";
import { AddCredentialSidecar } from "@/components/add-credential-sidecar";

export const metadata: Metadata = { title: "Guard" };

const GUARD_STATUS_LABEL: Record<string, string> = {
  active: "Active",
  on_leave: "On Leave",
  inactive: "Inactive",
  terminated: "Terminated",
};

function InfoItem({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value || "—"}</dd>
    </div>
  );
}

export default async function GuardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const data = await getGuardWithCredentials(agency.id, id);

  if (!data) notFound();
  const { guard } = data;
  const fullName = `${guard.firstName}${guard.middleName ? ` ${guard.middleName}` : ""} ${guard.lastName}`;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <Link
        href="/guards"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to guards
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="text-2xl">{fullName}</CardTitle>
            <Badge variant="secondary">
              {GUARD_STATUS_LABEL[guard.status] ?? guard.status}
            </Badge>
            <Link
              href={`/guards/${guard.id}/edit`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "ml-auto gap-2",
              )}
            >
              <Pencil className="size-4" aria-hidden />
              Edit
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <InfoItem label="First Name" value={guard.firstName} />
            <InfoItem label="Middle Name" value={guard.middleName} />
            <InfoItem label="Last Name" value={guard.lastName} />
            <InfoItem
              label="Status"
              value={GUARD_STATUS_LABEL[guard.status] ?? guard.status}
            />
            <InfoItem label="Employee No." value={guard.employeeNo} />
            <InfoItem label="Phone" value={guard.phone} />
            <InfoItem label="Email" value={guard.email} />
            <InfoItem
              label="Date Hired"
              value={
                guard.dateHired
                  ? format(parseISO(guard.dateHired), "MMM d, yyyy")
                  : null
              }
            />
            <InfoItem label="SSS No." value={guard.sssNo} />
            <InfoItem label="PhilHealth No." value={guard.philhealthNo} />
            <InfoItem label="Pag-IBIG No." value={guard.pagibigNo} />
            <InfoItem label="TIN" value={guard.tin} />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Licenses &amp; Certifications</CardTitle>
          <CardDescription>
            Status reflects the 30 / 7-day expiry windows.
          </CardDescription>
          <CardAction>
            <AddCredentialSidecar guardId={guard.id} />
          </CardAction>
        </CardHeader>
        <CardContent>
          <CredentialsTable guardId={guard.id} initialData={data} />
        </CardContent>
      </Card>
    </div>
  );
}
