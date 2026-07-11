"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sidecar } from "@/components/sidecar";

/**
 * Reusable destructive-confirm control. Takes a server action already bound to
 * its target id (`action.bind(null, id)` in the RSC), confirms in an accessible
 * Sidecar, then invalidates the given TanStack keys, toasts, and navigates.
 */
export function ConfirmDeleteButton({
  action,
  title,
  description,
  confirmLabel = "Delete",
  successMessage = "Deleted",
  triggerLabel = "Delete",
  redirectTo,
  invalidateKeys = [],
}: {
  action: () => Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  successMessage?: string;
  triggerLabel?: string;
  redirectTo?: string;
  invalidateKeys?: QueryKey[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const queryClient = useQueryClient();

  const onConfirm = () =>
    startTransition(async () => {
      await action();
      await Promise.all(
        invalidateKeys.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success(successMessage);
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
    });

  return (
    <Sidecar
      open={open}
      onOpenChange={setOpen}
      title={title}
      description={description}
      trigger={
        <Button variant="destructive" size="sm" className="gap-2">
          <Trash2 className="size-4" aria-hidden />
          {triggerLabel}
        </Button>
      }
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={pending}>
            {pending ? "Deleting…" : confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
    </Sidecar>
  );
}
