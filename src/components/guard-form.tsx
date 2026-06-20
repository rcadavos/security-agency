"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGuard } from "@/app/(app)/guards/actions";
import { EMPTY_FORM_STATE, type FormState } from "@/lib/form-state";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On leave" },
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

export function GuardForm() {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    createGuard,
    EMPTY_FORM_STATE,
  );
  const errs = state.fieldErrors ?? {};
  const uid = useId();

  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">Personal details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="firstName">
              First name <span className="text-danger">*</span>
            </Label>
            <Input
              id="firstName"
              name="firstName"
              required
              autoComplete="given-name"
              aria-invalid={!!errs.firstName}
              aria-describedby={errs.firstName ? `${uid}-firstName` : undefined}
            />
            <FieldError id={`${uid}-firstName`} errors={errs.firstName} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lastName">
              Last name <span className="text-danger">*</span>
            </Label>
            <Input
              id="lastName"
              name="lastName"
              required
              autoComplete="family-name"
              aria-invalid={!!errs.lastName}
              aria-describedby={errs.lastName ? `${uid}-lastName` : undefined}
            />
            <FieldError id={`${uid}-lastName`} errors={errs.lastName} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="middleName">Middle name</Label>
            <Input id="middleName" name="middleName" autoComplete="additional-name" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="status">Status</Label>
            <select id="status" name="status" defaultValue="active" className={selectClass}>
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
        <legend className="mb-1 text-sm font-semibold">Contact & employment</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="employeeNo">Employee No.</Label>
            <Input id="employeeNo" name="employeeNo" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="dateHired">Date hired</Label>
            <Input id="dateHired" name="dateHired" type="date" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              aria-invalid={!!errs.email}
              aria-describedby={errs.email ? `${uid}-email` : undefined}
            />
            <FieldError id={`${uid}-email`} errors={errs.email} />
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">
          Government IDs <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sssNo">SSS No.</Label>
            <Input id="sssNo" name="sssNo" inputMode="numeric" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="philhealthNo">PhilHealth No.</Label>
            <Input id="philhealthNo" name="philhealthNo" inputMode="numeric" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pagibigNo">Pag-IBIG No.</Label>
            <Input id="pagibigNo" name="pagibigNo" inputMode="numeric" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tin">TIN</Label>
            <Input id="tin" name="tin" inputMode="numeric" />
          </div>
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Saving…" : "Save guard"}
        </Button>
      </div>
    </form>
  );
}
