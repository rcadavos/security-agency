"use client";

import { useActionState, useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient, updateClient } from "@/app/(app)/clients/actions";
import { EMPTY_FORM_STATE, type FormState } from "@/lib/form-state";
import { queryKeys } from "@/lib/query-keys";
import type { ClientDetail } from "@/lib/queries";

const textareaClass =
  "min-h-[72px] w-full rounded-md border border-input bg-secondary px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-xs text-danger">
      {errors.join(" ")}
    </p>
  );
}

export function ClientForm({
  mode = "create",
  client,
}: {
  mode?: "create" | "edit";
  client?: ClientDetail;
}) {
  const isEdit = mode === "edit";
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    isEdit ? updateClient : createClient,
    EMPTY_FORM_STATE,
  );
  const errs = state.fieldErrors ?? {};
  const uid = useId();
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (state.ok && state.redirectTo) {
      queryClient.invalidateQueries({ queryKey: queryKeys.clients });
      if (client) {
        queryClient.invalidateQueries({ queryKey: queryKeys.client(client.id) });
      }
      toast.success(isEdit ? "Client updated" : "Client added");
      router.push(state.redirectTo);
    }
  }, [state, router, queryClient, client, isEdit]);

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      {client ? <input type="hidden" name="id" value={client.id} /> : null}

      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">Client Details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="name">
              Client Name <span className="text-danger">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={client?.name}
              aria-invalid={!!errs.name}
              aria-describedby={errs.name ? `${uid}-name` : undefined}
            />
            <FieldError id={`${uid}-name`} errors={errs.name} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ratePerGuardDay">Rate per Guard-Day (₱)</Label>
            <Input
              id="ratePerGuardDay"
              name="ratePerGuardDay"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              defaultValue={client?.ratePerGuardDay ?? undefined}
              aria-invalid={!!errs.ratePerGuardDay}
              aria-describedby={
                errs.ratePerGuardDay ? `${uid}-ratePerGuardDay` : undefined
              }
            />
            <FieldError
              id={`${uid}-ratePerGuardDay`}
              errors={errs.ratePerGuardDay}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">Contact</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="contactName">Contact Person</Label>
            <Input
              id="contactName"
              name="contactName"
              autoComplete="name"
              defaultValue={client?.contactName ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="contactPhone">Contact Phone</Label>
            <Input
              id="contactPhone"
              name="contactPhone"
              type="tel"
              inputMode="tel"
              defaultValue={client?.contactPhone ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="contactEmail">Contact Email</Label>
            <Input
              id="contactEmail"
              name="contactEmail"
              type="email"
              inputMode="email"
              defaultValue={client?.contactEmail ?? undefined}
              aria-invalid={!!errs.contactEmail}
              aria-describedby={
                errs.contactEmail ? `${uid}-contactEmail` : undefined
              }
            />
            <FieldError id={`${uid}-contactEmail`} errors={errs.contactEmail} />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="address">Address</Label>
            <textarea
              id="address"
              name="address"
              className={textareaClass}
              defaultValue={client?.address ?? undefined}
            />
          </div>
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save Changes" : "Save Client"}
        </Button>
      </div>
    </form>
  );
}
