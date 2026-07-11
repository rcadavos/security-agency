import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { format, parseISO } from "date-fns";
import { ChevronLeft, Pencil } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getIncident } from "@/lib/queries";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { SeverityBadge } from "@/components/severity-badge";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { deleteIncident } from "@/app/(app)/incidents/actions";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Incident" };

export default async function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const incident = await getIncident(agency.id, id);

  if (!incident) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/incidents"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to incidents
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <CardTitle className="text-2xl">{incident.title}</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {format(parseISO(incident.occurredAt), "EEEE, MMM d, yyyy 'at' h:mm a")}
              </p>
            </div>
            <SeverityBadge severity={incident.severity} />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Link
              href={`/incidents/${incident.id}/edit`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-2",
              )}
            >
              <Pencil className="size-4" aria-hidden />
              Edit
            </Link>
            <ConfirmDeleteButton
              action={deleteIncident.bind(null, incident.id)}
              title="Delete this incident?"
              description="The incident record will be permanently removed."
              successMessage="Incident deleted"
              redirectTo="/incidents"
              invalidateKeys={[queryKeys.incidents]}
            />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Guard Involved</dt>
              <dd className="text-sm">
                {incident.guardId && incident.guardName ? (
                  <Link
                    href={`/guards/${incident.guardId}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {incident.guardName}
                  </Link>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Post</dt>
              <dd className="text-sm">
                {incident.postId && incident.postName ? (
                  <Link
                    href={`/posts/${incident.postId}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {incident.postName}
                  </Link>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>

          <div>
            <dt className="text-xs text-muted-foreground">Details</dt>
            <dd className="mt-1 text-sm whitespace-pre-line">
              {incident.description || "No additional details recorded."}
            </dd>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
