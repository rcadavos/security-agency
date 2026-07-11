"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDutyDetail } from "@/app/(app)/ddo/actions";
import { EMPTY_FORM_STATE, type FormState } from "@/lib/form-state";
import { queryKeys } from "@/lib/query-keys";
import type { Option } from "@/lib/queries";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-secondary px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-xs text-danger">
      {errors.join(" ")}
    </p>
  );
}

export function DutyDetailForm({
  ddoId,
  guardOptions,
  postOptions,
  onSuccess,
}: {
  ddoId: string;
  guardOptions: Option[];
  postOptions: Option[];
  onSuccess?: () => void;
}) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    createDutyDetail,
    EMPTY_FORM_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const errs = state.fieldErrors ?? {};
  const uid = useId();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (state.ok) {
      toast.success("Assignment added");
      formRef.current?.reset();
      queryClient.invalidateQueries({ queryKey: queryKeys.ddo(ddoId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.ddos });
      onSuccess?.();
    }
  }, [state, queryClient, ddoId, onSuccess]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="ddoId" value={ddoId} />

      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="guardId">
          Guard <span className="text-danger">*</span>
        </Label>
        <select
          id="guardId"
          name="guardId"
          className={selectClass}
          defaultValue=""
          required
          aria-invalid={!!errs.guardId}
          aria-describedby={errs.guardId ? `${uid}-guardId` : undefined}
        >
          <option value="" disabled>
            Select a guard…
          </option>
          {guardOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <FieldError id={`${uid}-guardId`} errors={errs.guardId} />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="postId">
          Post <span className="text-danger">*</span>
        </Label>
        <select
          id="postId"
          name="postId"
          className={selectClass}
          defaultValue=""
          required
          aria-invalid={!!errs.postId}
          aria-describedby={errs.postId ? `${uid}-postId` : undefined}
        >
          <option value="" disabled>
            Select a post…
          </option>
          {postOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <FieldError id={`${uid}-postId`} errors={errs.postId} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="shiftStart">Shift Start</Label>
          <Input id="shiftStart" name="shiftStart" type="time" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="shiftEnd">Shift End</Label>
          <Input id="shiftEnd" name="shiftEnd" type="time" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dateFrom">
            From <span className="text-danger">*</span>
          </Label>
          <Input
            id="dateFrom"
            name="dateFrom"
            type="date"
            required
            aria-invalid={!!errs.dateFrom}
            aria-describedby={errs.dateFrom ? `${uid}-dateFrom` : undefined}
          />
          <FieldError id={`${uid}-dateFrom`} errors={errs.dateFrom} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dateTo">To</Label>
          <Input
            id="dateTo"
            name="dateTo"
            type="date"
            aria-invalid={!!errs.dateTo}
            aria-describedby={errs.dateTo ? `${uid}-dateTo` : undefined}
          />
          <FieldError id={`${uid}-dateTo`} errors={errs.dateTo} />
        </div>
      </div>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Adding…" : "Add Assignment"}
        </Button>
      </div>
    </form>
  );
}
