"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAgency } from "@/lib/auth";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { clientSchema, type ClientInput } from "@/lib/validation";
import { fieldErrorsFrom } from "@/lib/zod-errors";
import type { FormState } from "@/lib/form-state";

/** Map validated camelCase input to the snake_case `clients` columns. */
function clientPayload(v: ClientInput) {
  return {
    name: v.name,
    contact_name: v.contactName ?? null,
    contact_email: v.contactEmail ?? null,
    contact_phone: v.contactPhone ?? null,
    address: v.address ?? null,
    rate_per_guard_day: v.ratePerGuardDay ?? null,
  };
}

export async function createClient(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const parsed = clientSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("clients")
    .insert({ agency_id: agency.id, ...clientPayload(parsed.data) })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not save client." };
  }

  const id = (data as { id: string }).id;
  revalidatePath("/clients");
  return { ok: true, redirectTo: `/clients/${id}` };
}

export async function updateClient(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid client." };
  }

  const parsed = clientSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("clients")
    .update({ ...clientPayload(parsed.data), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("agency_id", agency.id)
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not update client." };
  }

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  return { ok: true, redirectTo: `/clients/${id}` };
}

export async function deleteClient(id: string): Promise<void> {
  const { agency } = await requireAgency();
  if (!id) return;

  const supabase = await createSupabaseClient();
  await supabase
    .from("clients")
    .delete()
    .eq("id", id)
    .eq("agency_id", agency.id);

  revalidatePath("/clients");
  revalidatePath("/posts");
}
