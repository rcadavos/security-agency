"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sidecar } from "@/components/sidecar";
import { IncidentForm } from "@/components/incident-form";
import type { Option } from "@/lib/queries";

export function LogIncidentSidecar({
  guardOptions,
  postOptions,
  defaultOccurredAt,
}: {
  guardOptions: Option[];
  postOptions: Option[];
  defaultOccurredAt: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sidecar
      open={open}
      onOpenChange={setOpen}
      title="Log Incident"
      description="Capture an incident quickly — only a title and time are required."
      trigger={
        <Button size="lg" className="gap-2">
          <Plus className="size-4" aria-hidden />
          Log Incident
        </Button>
      }
    >
      <IncidentForm
        guardOptions={guardOptions}
        postOptions={postOptions}
        defaultOccurredAt={defaultOccurredAt}
        onSuccess={() => setOpen(false)}
      />
    </Sidecar>
  );
}
