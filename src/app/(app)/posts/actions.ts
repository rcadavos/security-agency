"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAgency } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { postSchema, type PostInput } from "@/lib/validation";
import { fieldErrorsFrom } from "@/lib/zod-errors";
import type { FormState } from "@/lib/form-state";

/** Map validated camelCase input to the snake_case `posts` columns. */
function postPayload(v: PostInput) {
  return {
    name: v.name,
    client_id: v.clientId ?? null,
    location: v.location ?? null,
    rate_per_guard_day: v.ratePerGuardDay ?? null,
  };
}

/** Authz: a referenced client must belong to the caller's agency. */
async function assertClient(
  supabase: Awaited<ReturnType<typeof createClient>>,
  agencyId: string,
  clientId: string | undefined,
): Promise<FormState | null> {
  if (!clientId) return null;
  const { data } = await supabase
    .from("clients")
    .select("id")
    .eq("id", clientId)
    .eq("agency_id", agencyId)
    .maybeSingle();
  return data ? null : { ok: false, error: "Client not found in your agency." };
}

export async function createPost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const clientError = await assertClient(supabase, agency.id, v.clientId);
  if (clientError) return clientError;

  const { data, error } = await supabase
    .from("posts")
    .insert({ agency_id: agency.id, ...postPayload(v) })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not save post." };
  }

  const id = (data as { id: string }).id;
  revalidatePath("/posts");
  if (v.clientId) revalidatePath(`/clients/${v.clientId}`);
  return { ok: true, redirectTo: `/posts/${id}` };
}

export async function updatePost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const { agency } = await requireAgency();

  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid post." };
  }

  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }
  const v = parsed.data;

  const supabase = await createClient();
  const clientError = await assertClient(supabase, agency.id, v.clientId);
  if (clientError) return clientError;

  const { data, error } = await supabase
    .from("posts")
    .update({ ...postPayload(v), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("agency_id", agency.id)
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not update post." };
  }

  revalidatePath("/posts");
  revalidatePath(`/posts/${id}`);
  if (v.clientId) revalidatePath(`/clients/${v.clientId}`);
  return { ok: true, redirectTo: `/posts/${id}` };
}

export async function deletePost(id: string): Promise<void> {
  const { agency } = await requireAgency();
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("posts").delete().eq("id", id).eq("agency_id", agency.id);

  revalidatePath("/posts");
}
