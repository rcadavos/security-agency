/**
 * Demo seed for the license/cert expiry tracker.
 *
 *   1. Sign up in the app, then copy your user id from the Supabase dashboard
 *      (Authentication → Users).
 *   2. Add to .env.local:
 *        SEED_OWNER_USER_ID="<your-user-uuid>"
 *        SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"   # server-only secret
 *   3. Run `pnpm db:seed`.
 *
 * Uses the service-role key (bypasses RLS) and seeds guards with credentials
 * spread across every expiry window so the dashboard shows all states.
 */
import { createClient } from "@supabase/supabase-js";
import { addDays, format } from "date-fns";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // not present — ignore
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ownerUserId = process.env.SEED_OWNER_USER_ID ?? "seed-demo-owner";

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false },
});
const d = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd");

async function main() {
  console.log(`Seeding agency for owner: ${ownerUserId}`);

  await supabase
    .from("agencies")
    .upsert(
      { owner_user_id: ownerUserId, name: "Demo Security Agency" },
      { onConflict: "owner_user_id" },
    );

  const { data: agency, error: agencyErr } = await supabase
    .from("agencies")
    .select("id")
    .eq("owner_user_id", ownerUserId)
    .single();

  if (agencyErr || !agency) {
    throw new Error(`Could not provision demo agency: ${agencyErr?.message}`);
  }
  const agencyId = (agency as { id: string }).id;

  // Reset prior demo data (credentials cascade with guards).
  await supabase.from("guards").delete().eq("agency_id", agencyId);

  const roster = [
    { first_name: "Juan", last_name: "Dela Cruz", employee_no: "G-001" },
    { first_name: "Maria", last_name: "Santos", employee_no: "G-002" },
    { first_name: "Pedro", last_name: "Reyes", employee_no: "G-003" },
    { first_name: "Ana", last_name: "Bautista", employee_no: "G-004" },
  ];

  const { data: inserted, error: guardErr } = await supabase
    .from("guards")
    .insert(roster.map((g) => ({ agency_id: agencyId, status: "active", ...g })))
    .select("id");

  if (guardErr || !inserted) {
    throw new Error(`Could not insert guards: ${guardErr?.message}`);
  }

  const [juan, maria, pedro, ana] = inserted as { id: string }[];

  const { error: credErr } = await supabase.from("credentials").insert([
    // Juan — expired LISG (contract-killer) + valid NBI.
    { agency_id: agencyId, guard_id: juan.id, type: "lisg", identifier: "LISG-2023-1187", expires_on: d(-12) },
    { agency_id: agencyId, guard_id: juan.id, type: "nbi_clearance", expires_on: d(210) },
    // Maria — expiring this week + expiring soon.
    { agency_id: agencyId, guard_id: maria.id, type: "drug_test", expires_on: d(4) },
    { agency_id: agencyId, guard_id: maria.id, type: "neuro_test", expires_on: d(22) },
    // Pedro — all valid.
    { agency_id: agencyId, guard_id: pedro.id, type: "lisg", identifier: "LISG-2025-0421", expires_on: d(300) },
    { agency_id: agencyId, guard_id: pedro.id, type: "medical_cert", expires_on: d(120) },
    // Ana — soon training cert + expired police clearance.
    { agency_id: agencyId, guard_id: ana.id, type: "inservice_training", expires_on: d(15) },
    { agency_id: agencyId, guard_id: ana.id, type: "police_clearance", expires_on: d(-3) },
  ]);

  if (credErr) throw new Error(`Could not insert credentials: ${credErr.message}`);

  console.log(`Seeded ${inserted.length} guards with credentials. Done.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
