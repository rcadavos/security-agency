"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDdo, updateDdo } from "@/app/(app)/ddo/actions";
import { EMPTY_FORM_STATE, type FormState } from "@/lib/form-state";
import { queryKeys } from "@/lib/query-keys";
import {
  DDO_STATUS_LABELS,
  DDO_STATUSES,
  DDO_TYPE_LABELS,
  DDO_TYPES,
  type DdoType,
} from "@/lib/constants";
import type { DdoDetail, Option } from "@/lib/queries";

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

export function DdoForm({
  mode = "create",
  ddo,
  clientOptions,
}: {
  mode?: "create" | "edit";
  ddo?: DdoDetail;
  clientOptions: Option[];
}) {
  const isEdit = mode === "edit";
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    isEdit ? updateDdo : createDdo,
    EMPTY_FORM_STATE,
  );
  const [type, setType] = useState<DdoType>(ddo?.type ?? "client");
  const errs = state.fieldErrors ?? {};
  const uid = useId();
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (state.ok && state.redirectTo) {
      queryClient.invalidateQueries({ queryKey: queryKeys.ddos });
      if (ddo) {
        queryClient.invalidateQueries({ queryKey: queryKeys.ddo(ddo.id) });
      }
      toast.success(isEdit ? "Duty order updated" : "Duty order created");
      router.push(state.redirectTo);
    }
  }, [state, router, queryClient, ddo, isEdit]);

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      {ddo ? <input type="hidden" name="id" value={ddo.id} /> : null}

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
          <Label htmlFor="type">Type</Label>
          <select
            id="type"
            name="type"
            className={selectClass}
            value={type}
            onChange={(e) => setType(e.target.value as DdoType)}
          >
            {DDO_TYPES.map((t) => (
              <option key={t} value={t}>
                {DDO_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="clientId">
            Client{" "}
            {type === "client" ? (
              <span className="text-danger">*</span>
            ) : (
              <span className="font-normal text-muted-foreground">(internal)</span>
            )}
          </Label>
          <select
            id="clientId"
            name="clientId"
            className={selectClass}
            defaultValue={ddo?.clientId ?? ""}
            disabled={type === "internal"}
            aria-invalid={!!errs.clientId}
            aria-describedby={errs.clientId ? `${uid}-clientId` : undefined}
          >
            <option value="">Select a client…</option>
            {clientOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <FieldError id={`${uid}-clientId`} errors={errs.clientId} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reference">Reference No.</Label>
          <Input
            id="reference"
            name="reference"
            placeholder="e.g. DDO-2026-001"
            defaultValue={ddo?.reference ?? undefined}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            name="title"
            placeholder="e.g. June deployment"
            defaultValue={ddo?.title ?? undefined}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="effectiveFrom">
            Effective From <span className="text-danger">*</span>
          </Label>
          <Input
            id="effectiveFrom"
            name="effectiveFrom"
            type="date"
            required
            defaultValue={ddo?.effectiveFrom}
            aria-invalid={!!errs.effectiveFrom}
            aria-describedby={errs.effectiveFrom ? `${uid}-effectiveFrom` : undefined}
          />
          <FieldError id={`${uid}-effectiveFrom`} errors={errs.effectiveFrom} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="effectiveTo">Effective To</Label>
          <Input
            id="effectiveTo"
            name="effectiveTo"
            type="date"
            defaultValue={ddo?.effectiveTo ?? undefined}
            aria-invalid={!!errs.effectiveTo}
            aria-describedby={errs.effectiveTo ? `${uid}-effectiveTo` : undefined}
          />
          <FieldError id={`${uid}-effectiveTo`} errors={errs.effectiveTo} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            name="status"
            className={selectClass}
            defaultValue={ddo?.status ?? "draft"}
          >
            {DDO_STATUSES.map((s) => (
              <option key={s} value={s}>
                {DDO_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save Changes" : "Create Duty Order"}
        </Button>
      </div>
    </form>
  );
}
