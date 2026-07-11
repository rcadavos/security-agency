"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAgency } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { incidentSchema, type IncidentInput } from "@/lib/validation";
import { fieldErrorsFrom } from "@/lib/zod-errors";
import type { FormState } from "@/lib/form-state";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Map validated camelCase input to the snake_case `incidents` columns. */
function incidentPayload(v: IncidentInput) {
  return {
    guard_id: v.guardId ?? null,
    post_id: v.postId ?? null,
    occurred_at: v.occurredAt,
    severity: v.severity,
    title: v.title,
    description: v.description ?? null,
  };
}

/** Optional FK references must belong to the agency (RLS also enforces this). */
async function assertRefs(
  supabase: Supabase,
  agencyId: string,
  v: IncidentInput,
): Promise<FormState | null> {
  if (v.guardId) {
    const { data } = await supabase
      .from("guards")
      .select("id")
      .eq("id", v.guardId)
      .eq("agency_id", agencyId)
      .maybeSingle();
    if (!data) return { ok: false, error: "Guard not found in your agency." };
  }
  if (v.postId) {
    const { data } = await supabase
      .from("posts")
      .select("id")
      .eq("id", v.postId)
      .eq("agency_id", agencyId)
      .maybeSingle();
    if (!data) return { ok: false, error: "Post not found in your agency." };
  }
  return null;
}

export async function createIncident(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const parsed = incidentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const refError = await assertRefs(supabase, agency.id, v);
  if (refError) return refError;

  const { error } = await supabase
    .from("incidents")
    .insert({ agency_id: agency.id, ...incidentPayload(v) });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/incidents");
  // No redirect: the quick-log sidecar stays on the list and refetches.
  return { ok: true };
}

export async function updateIncident(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid incident." };
  }

  const parsed = incidentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const refError = await assertRefs(supabase, agency.id, v);
  if (refError) return refError;

  const { data, error } = await supabase
    .from("incidents")
    .update(incidentPayload(v))
    .eq("id", id)
    .eq("agency_id", agency.id)
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not update incident." };
  }

  revalidatePath("/incidents");
  revalidatePath(`/incidents/${id}`);
  return { ok: true, redirectTo: `/incidents/${id}` };
}

export async function deleteIncident(id: string): Promise<void> {
  const { agency } = await requireAgency();
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("incidents")
    .delete()
    .eq("id", id)
    .eq("agency_id", agency.id);

  revalidatePath("/incidents");
}
