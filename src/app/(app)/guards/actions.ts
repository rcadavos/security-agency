"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAgency } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { credentialSchema, guardSchema } from "@/lib/validation";
import type { FormState } from "@/lib/form-state";

function fieldErrorsFrom(err: z.ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path[0] != null ? String(issue.path[0]) : "_form";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

export async function createGuard(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const parsed = guardSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("guards")
    .insert({
      agency_id: agency.id,
      first_name: v.firstName,
      last_name: v.lastName,
      middle_name: v.middleName ?? null,
      employee_no: v.employeeNo ?? null,
      phone: v.phone ?? null,
      email: v.email ?? null,
      status: v.status,
      sss_no: v.sssNo ?? null,
      philhealth_no: v.philhealthNo ?? null,
      pagibig_no: v.pagibigNo ?? null,
      tin: v.tin ?? null,
      date_hired: v.dateHired ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not save guard." };
  }

  revalidatePath("/guards");
  revalidatePath("/dashboard");
  redirect(`/guards/${(data as { id: string }).id}`);
}

export async function createCredential(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const parsed = credentialSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();

  // Authorization: the guard must belong to the caller's agency (RLS also
  // enforces this, but we fail fast with a clear message).
  const { data: guard } = await supabase
    .from("guards")
    .select("id")
    .eq("id", v.guardId)
    .eq("agency_id", agency.id)
    .maybeSingle();
  if (!guard) {
    return { ok: false, error: "Guard not found in your agency." };
  }

  const { error } = await supabase.from("credentials").insert({
    agency_id: agency.id,
    guard_id: v.guardId,
    type: v.type,
    identifier: v.identifier ?? null,
    issued_on: v.issuedOn ?? null,
    expires_on: v.expiresOn,
    notes: v.notes ?? null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/guards/${v.guardId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteCredential(
  credentialId: string,
  guardId: string,
): Promise<void> {
  const { agency } = await requireAgency();
  if (!credentialId) return;

  const supabase = await createClient();
  await supabase
    .from("credentials")
    .delete()
    .eq("id", credentialId)
    .eq("agency_id", agency.id);

  revalidatePath(`/guards/${guardId}`);
  revalidatePath("/dashboard");
}
