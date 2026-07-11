import type { Metadata } from "next";
import { format } from "date-fns";
import { TriangleAlert } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import {
  listIncidents,
  listGuardOptions,
  listPostOptions,
} from "@/lib/queries";
import { Card, CardContent } from "@/components/ui/card";
import { IncidentsTable } from "@/components/incidents-table";
import { LogIncidentSidecar } from "@/components/log-incident-sidecar";

export const metadata: Metadata = { title: "Incidents" };

export default async function IncidentsPage() {
  const { agency } = await requireAgency();
  const [incidents, guardOptions, postOptions] = await Promise.all([
    listIncidents(agency.id),
    listGuardOptions(agency.id),
    listPostOptions(agency.id),
  ]);

  // Precompute "now" server-side (datetime-local format) — never in the client
  // render, to avoid an SSR hydration mismatch at the minute boundary.
  const defaultOccurredAt = format(new Date(), "yyyy-MM-dd'T'HH:mm");
  const postOpts = postOptions.map(({ value, label }) => ({ value, label }));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Incidents</h1>
          <p className="text-sm text-muted-foreground">
            {incidents.length} incident{incidents.length === 1 ? "" : "s"} logged.
          </p>
        </div>
        <LogIncidentSidecar
          guardOptions={guardOptions}
          postOptions={postOpts}
          defaultOccurredAt={defaultOccurredAt}
        />
      </header>

      {incidents.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg bg-muted/40 px-4 py-12 text-center">
              <TriangleAlert className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-2 font-medium">No incidents logged</p>
              <p className="text-sm text-muted-foreground">
                Use quick-log to capture incidents as they happen in the field.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <IncidentsTable initialData={incidents} />
      )}
    </div>
  );
}
