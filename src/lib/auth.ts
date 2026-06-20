import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Agency } from "@/lib/db-types";
import { PLATFORM_ROLES, type PlatformRole } from "@/lib/constants";

/**
 * Resolves the current tenant (agency) and platform role for the signed-in user.
 *
 * New signups are provisioned at the DB by the `on_auth_user_created` trigger
 * (`public.handle_new_user`, migration 0002) which creates the profile + agency.
 * This helper is SELECT-first and only falls back to an INSERT to cover users
 * created BEFORE that trigger existed. RLS guarantees a user only reads/writes
 * rows for an agency they own (or everything, if superadmin); the fallback
 * INSERT is RLS-safe because `owner_user_id = auth.uid()::text` satisfies the
 * agencies WITH CHECK.
 *
 * Errors are surfaced with the underlying PostgREST code/message — a generic
 * throw here previously masked "table missing" (PGRST205) vs "RLS denied" (42501).
 */
export async function requireAgency(): Promise<{
  agency: Agency;
  userId: string;
  email: string | null;
  role: PlatformRole;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const agency = await resolveAgency(supabase, user.id);

  // Platform role. Validate against the known set so any unexpected/invalid DB
  // value fails safe to the least-privileged role (it gates superadmin access).
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  const raw = profile?.role;
  const role: PlatformRole = (PLATFORM_ROLES as readonly string[]).includes(
    raw as string,
  )
    ? (raw as PlatformRole)
    : "user";

  return { agency, userId: user.id, email: user.email ?? null, role };
}

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

async function resolveAgency(
  supabase: SupabaseServer,
  userId: string,
): Promise<Agency> {
  // 1) SELECT first — the trigger has almost certainly already provisioned it.
  const { data: existing, error: selectError } = await supabase
    .from("agencies")
    .select("*")
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (selectError) {
    throw new Error(
      `AGENCY_LOOKUP_FAILED [${selectError.code ?? "?"}]: ${selectError.message}` +
        (selectError.details ? ` | ${selectError.details}` : "") +
        (selectError.hint ? ` | hint: ${selectError.hint}` : ""),
    );
  }
  if (existing) return existing as Agency;

  // 2) Fallback for pre-trigger users: RLS-safe INSERT.
  const { data: created, error: insertError } = await supabase
    .from("agencies")
    .insert({ owner_user_id: userId, name: "My Security Agency" })
    .select("*")
    .single();

  if (created) return created as Agency;

  // 23505 = unique_violation: the trigger or a concurrent request won the race.
  // Any other error is a genuine failure — surface it.
  if (insertError && insertError.code !== "23505") {
    throw new Error(
      `AGENCY_PROVISION_FAILED [${insertError.code ?? "?"}]: ${insertError.message}` +
        (insertError.details ? ` | ${insertError.details}` : "") +
        (insertError.hint ? ` | hint: ${insertError.hint}` : ""),
    );
  }

  // Re-read the row the winner created.
  const { data: again, error: reReadError } = await supabase
    .from("agencies")
    .select("*")
    .eq("owner_user_id", userId)
    .maybeSingle();

  if (reReadError) {
    throw new Error(
      `AGENCY_LOOKUP_FAILED [${reReadError.code ?? "?"}]: ${reReadError.message}`,
    );
  }
  if (!again) {
    throw new Error(
      `AGENCY_PROVISION_FAILED${insertError ? ` [${insertError.code ?? "?"}]: ${insertError.message}` : ": insert + re-read both returned no row (RLS USING may be blocking the RETURNING row)"}`,
    );
  }

  return again as Agency;
}
