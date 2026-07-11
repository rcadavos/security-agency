"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createIncident, updateIncident } from "@/app/(app)/incidents/actions";
import { EMPTY_FORM_STATE, type FormState } from "@/lib/form-state";
import { queryKeys } from "@/lib/query-keys";
import {
  INCIDENT_SEVERITIES,
  INCIDENT_SEVERITY_LABELS,
} from "@/lib/constants";
import type { IncidentDetail, Option } from "@/lib/queries";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-secondary px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const textareaClass =
  "min-h-[96px] w-full rounded-md border border-input bg-secondary px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-xs text-danger">
      {errors.join(" ")}
    </p>
  );
}

export function IncidentForm({
  mode = "create",
  incident,
  guardOptions,
  postOptions,
  defaultOccurredAt,
  onSuccess,
}: {
  mode?: "create" | "edit";
  incident?: IncidentDetail;
  guardOptions: Option[];
  postOptions: Option[];
  /** datetime-local value (YYYY-MM-DDTHH:MM), precomputed server-side. */
  defaultOccurredAt: string;
  onSuccess?: () => void;
}) {
  const isEdit = mode === "edit";
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    isEdit ? updateIncident : createIncident,
    EMPTY_FORM_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const errs = state.fieldErrors ?? {};
  const uid = useId();
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!state.ok) return;
    queryClient.invalidateQueries({ queryKey: queryKeys.incidents });
    if (incident) {
      queryClient.invalidateQueries({ queryKey: queryKeys.incident(incident.id) });
    }
    toast.success(isEdit ? "Incident updated" : "Incident logged");
    if (state.redirectTo) {
      router.push(state.redirectTo);
    } else {
      formRef.current?.reset();
      onSuccess?.();
    }
  }, [state, router, queryClient, incident, isEdit, onSuccess]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4" noValidate>
      {incident ? <input type="hidden" name="id" value={incident.id} /> : null}

      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">
          What happened? <span className="text-danger">*</span>
        </Label>
        <Input
          id="title"
          name="title"
          required
          placeholder="e.g. Unauthorized entry attempt at Gate 2"
          defaultValue={incident?.title}
          aria-invalid={!!errs.title}
          aria-describedby={errs.title ? `${uid}-title` : undefined}
        />
        <FieldError id={`${uid}-title`} errors={errs.title} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="occurredAt">
            Occurred At <span className="text-danger">*</span>
          </Label>
          <Input
            id="occurredAt"
            name="occurredAt"
            type="datetime-local"
            required
            defaultValue={defaultOccurredAt}
            aria-invalid={!!errs.occurredAt}
            aria-describedby={errs.occurredAt ? `${uid}-occurredAt` : undefined}
          />
          <FieldError id={`${uid}-occurredAt`} errors={errs.occurredAt} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="severity">Severity</Label>
          <select
            id="severity"
            name="severity"
            className={selectClass}
            defaultValue={incident?.severity ?? "low"}
          >
            {INCIDENT_SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {INCIDENT_SEVERITY_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="guardId">Guard Involved</Label>
          <select
            id="guardId"
            name="guardId"
            className={selectClass}
            defaultValue={incident?.guardId ?? ""}
          >
            <option value="">Not Specified</option>
            {guardOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="postId">Post</Label>
          <select
            id="postId"
            name="postId"
            className={selectClass}
            defaultValue={incident?.postId ?? ""}
          >
            <option value="">Not Specified</option>
            {postOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Details</Label>
        <textarea
          id="description"
          name="description"
          className={textareaClass}
          placeholder="What, where, who, and any action taken."
          defaultValue={incident?.description ?? undefined}
        />
      </div>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save Changes" : "Log Incident"}
        </Button>
      </div>
    </form>
  );
}
