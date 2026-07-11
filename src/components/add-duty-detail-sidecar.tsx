"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sidecar } from "@/components/sidecar";
import { DutyDetailForm } from "@/components/duty-detail-form";
import type { Option } from "@/lib/queries";

export function AddDutyDetailSidecar({
  ddoId,
  guardOptions,
  postOptions,
}: {
  ddoId: string;
  guardOptions: Option[];
  postOptions: Option[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sidecar
      open={open}
      onOpenChange={setOpen}
      title="Add Assignment"
      description="Assign a guard to a post with a shift and date range."
      trigger={
        <Button size="sm" className="gap-2">
          <Plus className="size-4" aria-hidden />
          Add Assignment
        </Button>
      }
    >
      <DutyDetailForm
        ddoId={ddoId}
        guardOptions={guardOptions}
        postOptions={postOptions}
        onSuccess={() => setOpen(false)}
      />
    </Sidecar>
  );
}
