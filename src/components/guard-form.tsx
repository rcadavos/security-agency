"use client";

import { useActionState, useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGuard, updateGuard } from "@/app/(app)/guards/actions";
import { EMPTY_FORM_STATE, type FormState } from "@/lib/form-state";
import { queryKeys } from "@/lib/query-keys";
import type { GuardDetail } from "@/lib/queries";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On Leave" },
  { value: "inactive", label: "Inactive" },
  { value: "terminated", label: "Terminated" },
];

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

export function GuardForm({
  mode = "create",
  guard,
}: {
  mode?: "create" | "edit";
  guard?: GuardDetail;
}) {
  const isEdit = mode === "edit";
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    isEdit ? updateGuard : createGuard,
    EMPTY_FORM_STATE,
  );
  const errs = state.fieldErrors ?? {};
  const uid = useId();
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (state.ok && state.redirectTo) {
      queryClient.invalidateQueries({ queryKey: queryKeys.guards });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      if (guard) {
        queryClient.invalidateQueries({ queryKey: queryKeys.guard(guard.id) });
      }
      toast.success(isEdit ? "Guard updated" : "Guard added");
      router.push(state.redirectTo);
    }
  }, [state, router, queryClient, guard, isEdit]);

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      {guard ? <input type="hidden" name="id" value={guard.id} /> : null}

      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">Personal Details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="firstName">
              First Name <span className="text-danger">*</span>
            </Label>
            <Input
              id="firstName"
              name="firstName"
              required
              autoComplete="given-name"
              defaultValue={guard?.firstName}
              aria-invalid={!!errs.firstName}
              aria-describedby={errs.firstName ? `${uid}-firstName` : undefined}
            />
            <FieldError id={`${uid}-firstName`} errors={errs.firstName} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lastName">
              Last Name <span className="text-danger">*</span>
            </Label>
            <Input
              id="lastName"
              name="lastName"
              required
              autoComplete="family-name"
              defaultValue={guard?.lastName}
              aria-invalid={!!errs.lastName}
              aria-describedby={errs.lastName ? `${uid}-lastName` : undefined}
            />
            <FieldError id={`${uid}-lastName`} errors={errs.lastName} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="middleName">Middle Name</Label>
            <Input
              id="middleName"
              name="middleName"
              autoComplete="additional-name"
              defaultValue={guard?.middleName ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="status">Status</Label>
            <select
              id="status"
              name="status"
              defaultValue={guard?.status ?? "active"}
              className={selectClass}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">Contact & Employment</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="employeeNo">Employee No.</Label>
            <Input
              id="employeeNo"
              name="employeeNo"
              defaultValue={guard?.employeeNo ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="dateHired">Date Hired</Label>
            <Input
              id="dateHired"
              name="dateHired"
              type="date"
              defaultValue={guard?.dateHired ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              defaultValue={guard?.phone ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              defaultValue={guard?.email ?? undefined}
              aria-invalid={!!errs.email}
              aria-describedby={errs.email ? `${uid}-email` : undefined}
            />
            <FieldError id={`${uid}-email`} errors={errs.email} />
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">
          Government IDs{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sssNo">SSS No.</Label>
            <Input
              id="sssNo"
              name="sssNo"
              inputMode="numeric"
              defaultValue={guard?.sssNo ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="philhealthNo">PhilHealth No.</Label>
            <Input
              id="philhealthNo"
              name="philhealthNo"
              inputMode="numeric"
              defaultValue={guard?.philhealthNo ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pagibigNo">Pag-IBIG No.</Label>
            <Input
              id="pagibigNo"
              name="pagibigNo"
              inputMode="numeric"
              defaultValue={guard?.pagibigNo ?? undefined}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tin">TIN</Label>
            <Input
              id="tin"
              name="tin"
              inputMode="numeric"
              defaultValue={guard?.tin ?? undefined}
            />
          </div>
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save Changes" : "Save Guard"}
        </Button>
      </div>
    </form>
  );
}
