"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sidecar } from "@/components/sidecar";
import { CredentialForm } from "@/components/credential-form";

export function AddCredentialSidecar({ guardId }: { guardId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Sidecar
      open={open}
      onOpenChange={setOpen}
      title="Add Credential"
      description="Record a license or certification and its expiry date."
      trigger={
        <Button size="sm" className="gap-2">
          <Plus className="size-4" aria-hidden />
          Add Credential
        </Button>
      }
    >
      <CredentialForm guardId={guardId} onSuccess={() => setOpen(false)} />
    </Sidecar>
  );
}
