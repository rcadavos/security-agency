"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAgency } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  ddoSchema,
  dutyDetailSchema,
  type DdoInput,
} from "@/lib/validation";
import { fieldErrorsFrom } from "@/lib/zod-errors";
import type { FormState } from "@/lib/form-state";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Map validated camelCase input to the snake_case `duty_detail_orders` columns. */
function ddoPayload(v: DdoInput) {
  const isInternal = v.type === "internal";
  return {
    type: v.type,
    client_id: isInternal ? null : (v.clientId ?? null),
    reference: v.reference ?? null,
    title: v.title ?? null,
    effective_from: v.effectiveFrom,
    effective_to: v.effectiveTo ?? null,
    status: v.status,
  };
}

/** Confirm a referenced row exists within the agency (fail fast before write). */
async function belongsToAgency(
  supabase: Supabase,
  table: "clients" | "guards" | "posts" | "duty_detail_orders",
  id: string,
  agencyId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from(table)
    .select("id")
    .eq("id", id)
    .eq("agency_id", agencyId)
    .maybeSingle();
  return !!data;
}

export async function createDdo(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const parsed = ddoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  if (v.type === "client" && v.clientId) {
    if (!(await belongsToAgency(supabase, "clients", v.clientId, agency.id))) {
      return { ok: false, error: "Client not found in your agency." };
    }
  }

  const { data, error } = await supabase
    .from("duty_detail_orders")
    .insert({ agency_id: agency.id, ...ddoPayload(v) })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not save duty order." };
  }

  const id = (data as { id: string }).id;
  revalidatePath("/ddo");
  return { ok: true, redirectTo: `/ddo/${id}` };
}

export async function updateDdo(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid duty order." };
  }

  const parsed = ddoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  if (v.type === "client" && v.clientId) {
    if (!(await belongsToAgency(supabase, "clients", v.clientId, agency.id))) {
      return { ok: false, error: "Client not found in your agency." };
    }
  }

  const { data, error } = await supabase
    .from("duty_detail_orders")
    .update({ ...ddoPayload(v), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("agency_id", agency.id)
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not update duty order." };
  }

  revalidatePath("/ddo");
  revalidatePath(`/ddo/${id}`);
  return { ok: true, redirectTo: `/ddo/${id}` };
}

export async function deleteDdo(id: string): Promise<void> {
  const { agency } = await requireAgency();
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("duty_detail_orders")
    .delete()
    .eq("id", id)
    .eq("agency_id", agency.id);

  revalidatePath("/ddo");
}

export async function createDutyDetail(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const parsed = dutyDetailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const [okDdo, okGuard, okPost] = await Promise.all([
    belongsToAgency(supabase, "duty_detail_orders", v.ddoId, agency.id),
    belongsToAgency(supabase, "guards", v.guardId, agency.id),
    belongsToAgency(supabase, "posts", v.postId, agency.id),
  ]);
  if (!okDdo) return { ok: false, error: "Duty order not found in your agency." };
  if (!okGuard) return { ok: false, error: "Guard not found in your agency." };
  if (!okPost) return { ok: false, error: "Post not found in your agency." };

  const { error } = await supabase.from("duty_details").insert({
    agency_id: agency.id,
    ddo_id: v.ddoId,
    guard_id: v.guardId,
    post_id: v.postId,
    shift_start: v.shiftStart ?? null,
    shift_end: v.shiftEnd ?? null,
    date_from: v.dateFrom,
    date_to: v.dateTo ?? null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/ddo/${v.ddoId}`);
  revalidatePath("/ddo");
  return { ok: true };
}

export async function deleteDutyDetail(
  detailId: string,
  ddoId: string,
): Promise<void> {
  const { agency } = await requireAgency();
  if (!detailId) return;

  const supabase = await createClient();
  await supabase
    .from("duty_details")
    .delete()
    .eq("id", detailId)
    .eq("agency_id", agency.id);

  revalidatePath(`/ddo/${ddoId}`);
  revalidatePath("/ddo");
}
