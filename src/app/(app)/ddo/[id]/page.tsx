import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { format, parseISO } from "date-fns";
import { ChevronLeft, Pencil } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getDdo, listGuardOptions, listPostOptions } from "@/lib/queries";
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
import { DdoStatusBadge } from "@/components/ddo-status-badge";
import { DutyDetailsTable } from "@/components/duty-details-table";
import { AddDutyDetailSidecar } from "@/components/add-duty-detail-sidecar";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { deleteDdo } from "@/app/(app)/ddo/actions";
import { queryKeys } from "@/lib/query-keys";
import { DDO_TYPE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Duty Order" };

function InfoItem({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value || "—"}</dd>
    </div>
  );
}

export default async function DdoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const data = await getDdo(agency.id, id);

  if (!data) notFound();
  const { ddo, assignments } = data;

  const [guardOptions, allPostOptions] = await Promise.all([
    listGuardOptions(agency.id),
    listPostOptions(agency.id),
  ]);

  // For a client DDO, only offer that client's posts (plus unassigned/internal).
  const postOptions = (
    ddo.type === "client" && ddo.clientId
      ? allPostOptions.filter(
          (p) => p.clientId === ddo.clientId || p.clientId === null,
        )
      : allPostOptions
  ).map(({ value, label }) => ({ value, label }));

  const heading = ddo.reference || ddo.title || "Untitled order";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <Link
        href="/ddo"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to duty orders
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="text-2xl">{heading}</CardTitle>
            <DdoStatusBadge status={ddo.status} />
            <div className="ml-auto flex items-center gap-2">
              <Link
                href={`/ddo/${ddo.id}/edit`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "gap-2",
                )}
              >
                <Pencil className="size-4" aria-hidden />
                Edit
              </Link>
              <ConfirmDeleteButton
                action={deleteDdo.bind(null, ddo.id)}
                title={`Delete ${heading}?`}
                description="This removes the duty order and all its assignments."
                successMessage="Duty order deleted"
                redirectTo="/ddo"
                invalidateKeys={[queryKeys.ddos]}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">Type</dt>
              <dd className="text-sm">
                <Badge variant="secondary">{DDO_TYPE_LABELS[ddo.type]}</Badge>
              </dd>
            </div>
            <InfoItem
              label="Client"
              value={ddo.type === "internal" ? "Internal" : ddo.clientName}
            />
            <InfoItem label="Reference" value={ddo.reference} />
            <InfoItem label="Title" value={ddo.title} />
            <InfoItem
              label="Effective From"
              value={format(parseISO(ddo.effectiveFrom), "MMM d, yyyy")}
            />
            <InfoItem
              label="Effective To"
              value={
                ddo.effectiveTo
                  ? format(parseISO(ddo.effectiveTo), "MMM d, yyyy")
                  : null
              }
            />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Assignments</CardTitle>
          <CardDescription>
            {assignments.length} guard{assignments.length === 1 ? "" : "s"}{" "}
            deployed to posts under this order.
          </CardDescription>
          <CardAction>
            <AddDutyDetailSidecar
              ddoId={ddo.id}
              guardOptions={guardOptions}
              postOptions={postOptions}
            />
          </CardAction>
        </CardHeader>
        <CardContent>
          <DutyDetailsTable ddoId={ddo.id} initialData={data} />
        </CardContent>
      </Card>
    </div>
  );
}
