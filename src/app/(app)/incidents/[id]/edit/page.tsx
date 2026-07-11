import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { format, parseISO } from "date-fns";
import { ChevronLeft } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import {
  getIncident,
  listGuardOptions,
  listPostOptions,
} from "@/lib/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { IncidentForm } from "@/components/incident-form";

export const metadata: Metadata = { title: "Edit Incident" };

export default async function EditIncidentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const [incident, guardOptions, postOptions] = await Promise.all([
    getIncident(agency.id, id),
    listGuardOptions(agency.id),
    listPostOptions(agency.id),
  ]);

  if (!incident) notFound();

  const defaultOccurredAt = format(
    parseISO(incident.occurredAt),
    "yyyy-MM-dd'T'HH:mm",
  );
  const postOpts = postOptions.map(({ value, label }) => ({ value, label }));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href={`/incidents/${id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to incident
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Edit Incident</CardTitle>
          <CardDescription>Update this incident record.</CardDescription>
        </CardHeader>
        <CardContent>
          <IncidentForm
            mode="edit"
            incident={incident}
            guardOptions={guardOptions}
            postOptions={postOpts}
            defaultOccurredAt={defaultOccurredAt}
          />
        </CardContent>
      </Card>
    </div>
  );
}
