"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCredential } from "@/app/(app)/guards/actions";
import { EMPTY_FORM_STATE, type FormState } from "@/lib/form-state";
import { CREDENTIAL_LABELS, type CredentialType } from "@/lib/compliance";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-secondary px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const TYPE_OPTIONS = Object.entries(CREDENTIAL_LABELS) as [
  CredentialType,
  string,
][];

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-xs text-danger">
      {errors.join(" ")}
    </p>
  );
}

export function CredentialForm({
  guardId,
  onSuccess,
}: {
  guardId: string;
  onSuccess?: () => void;
}) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    createCredential,
    EMPTY_FORM_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const errs = state.fieldErrors ?? {};
  const uid = useId();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (state.ok) {
      toast.success("Credential added");
      formRef.current?.reset();
      queryClient.invalidateQueries({ queryKey: queryKeys.guard(guardId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      onSuccess?.();
    }
  }, [state, queryClient, guardId, onSuccess]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="guardId" value={guardId} />

      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="type">
            Credential <span className="text-danger">*</span>
          </Label>
          <select id="type" name="type" defaultValue="lisg" className={selectClass} required>
            {TYPE_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="identifier">License / Certificate No.</Label>
          <Input id="identifier" name="identifier" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="issuedOn">Issued on</Label>
          <Input id="issuedOn" name="issuedOn" type="date" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="expiresOn">
            Expires on <span className="text-danger">*</span>
          </Label>
          <Input
            id="expiresOn"
            name="expiresOn"
            type="date"
            required
            aria-invalid={!!errs.expiresOn}
            aria-describedby={errs.expiresOn ? `${uid}-expiresOn` : undefined}
          />
          <FieldError id={`${uid}-expiresOn`} errors={errs.expiresOn} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Notes</Label>
        <Input id="notes" name="notes" placeholder="Optional" />
      </div>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Adding…" : "Add Credential"}
        </Button>
      </div>
    </form>
  );
}
