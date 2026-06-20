import "server-only";
import { addDays, format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import type { GuardRow, CredentialRow } from "@/lib/db-types";
import {
  complianceStatus,
  expiryPhrase,
  EXPIRY_SOON_DAYS,
  type ComplianceStatus,
  type CredentialType,
} from "@/lib/compliance";

export type AtRiskCredential = {
  credentialId: string;
  guardId: string;
  guardName: string;
  type: CredentialType;
  identifier: string | null;
  expiresOn: string;
  status: ComplianceStatus;
  phrase: string;
};

export type DashboardData = {
  guardCount: number;
  activeGuardCount: number;
  totalCredentials: number;
  counts: Record<ComplianceStatus, number>;
  atRisk: AtRiskCredential[];
};

const lastFirst = (lastName: string, firstName: string) =>
  `${lastName}, ${firstName}`;

/** Dashboard: headline counts + the at-risk credential queue (the moat). */
export async function getDashboardData(agencyId: string): Promise<DashboardData> {
  const supabase = await createClient();
  const now = new Date();
  const cutoff = format(addDays(now, EXPIRY_SOON_DAYS), "yyyy-MM-dd");

  const [guardRes, atRiskRes, totalRes] = await Promise.all([
    supabase.from("guards").select("id, status").eq("agency_id", agencyId),
    supabase
      .from("credentials")
      .select("id, guard_id, type, identifier, expires_on, guards(first_name, last_name)")
      .eq("agency_id", agencyId)
      .lte("expires_on", cutoff)
      .order("expires_on", { ascending: true }),
    supabase
      .from("credentials")
      .select("id", { count: "exact", head: true })
      .eq("agency_id", agencyId),
  ]);

  const guardRows = (guardRes.data ?? []) as Pick<GuardRow, "id" | "status">[];
  const guardCount = guardRows.length;
  const activeGuardCount = guardRows.filter((g) => g.status === "active").length;

  const counts: Record<ComplianceStatus, number> = {
    expired: 0,
    urgent: 0,
    soon: 0,
    valid: 0,
  };

  type AtRiskRow = {
    id: string;
    guard_id: string;
    type: CredentialType;
    identifier: string | null;
    expires_on: string;
    guards: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  };

  const atRisk: AtRiskCredential[] = ((atRiskRes.data ?? []) as AtRiskRow[]).map(
    (r) => {
      const g = Array.isArray(r.guards) ? r.guards[0] : r.guards;
      const status = complianceStatus(r.expires_on, now);
      counts[status] += 1;
      return {
        credentialId: r.id,
        guardId: r.guard_id,
        guardName: g ? lastFirst(g.last_name, g.first_name) : "Unknown",
        type: r.type,
        identifier: r.identifier,
        expiresOn: r.expires_on,
        status,
        phrase: expiryPhrase(r.expires_on, now),
      };
    },
  );

  const totalCredentials = totalRes.count ?? 0;
  counts.valid = Math.max(0, totalCredentials - atRisk.length);

  return { guardCount, activeGuardCount, totalCredentials, counts, atRisk };
}

export type GuardWithStatus = {
  id: string;
  name: string;
  employeeNo: string | null;
  status: string;
  credentialCount: number;
  worstStatus: ComplianceStatus | null;
  nextExpiry: string | null;
};

/** Guard roster with each guard's worst credential status, for the list view. */
export async function listGuardsWithStatus(agencyId: string): Promise<GuardWithStatus[]> {
  const supabase = await createClient();
  const now = new Date();

  const [guardRes, credRes] = await Promise.all([
    supabase
      .from("guards")
      .select("*")
      .eq("agency_id", agencyId)
      .order("last_name", { ascending: true })
      .order("first_name", { ascending: true }),
    supabase
      .from("credentials")
      .select("guard_id, expires_on")
      .eq("agency_id", agencyId),
  ]);

  const guardRows = (guardRes.data ?? []) as GuardRow[];
  const credRows = (credRes.data ?? []) as Pick<CredentialRow, "guard_id" | "expires_on">[];

  const rank: Record<ComplianceStatus, number> = {
    expired: 3,
    urgent: 2,
    soon: 1,
    valid: 0,
  };
  const byGuard = new Map<
    string,
    { count: number; worst: ComplianceStatus | null; next: string | null }
  >();

  for (const c of credRows) {
    const entry = byGuard.get(c.guard_id) ?? { count: 0, worst: null, next: null };
    entry.count += 1;
    const status = complianceStatus(c.expires_on, now);
    if (entry.worst === null || rank[status] > rank[entry.worst]) entry.worst = status;
    if (entry.next === null || c.expires_on < entry.next) entry.next = c.expires_on;
    byGuard.set(c.guard_id, entry);
  }

  return guardRows.map((g) => {
    const agg = byGuard.get(g.id);
    return {
      id: g.id,
      name: lastFirst(g.last_name, g.first_name),
      employeeNo: g.employee_no,
      status: g.status,
      credentialCount: agg?.count ?? 0,
      worstStatus: agg?.worst ?? null,
      nextExpiry: agg?.next ?? null,
    };
  });
}

export type GuardDetail = {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  employeeNo: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  sssNo: string | null;
  philhealthNo: string | null;
  pagibigNo: string | null;
  tin: string | null;
  dateHired: string | null;
};

export type CredentialView = {
  id: string;
  type: CredentialType;
  identifier: string | null;
  expiresOn: string;
  status: ComplianceStatus;
  phrase: string;
};

export type GuardWithCredentials = {
  guard: GuardDetail;
  credentials: CredentialView[];
};

/** Single guard plus all credentials, scoped to the agency. */
export async function getGuardWithCredentials(
  agencyId: string,
  guardId: string,
): Promise<GuardWithCredentials | null> {
  const supabase = await createClient();

  const { data: guardData } = await supabase
    .from("guards")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("id", guardId)
    .maybeSingle();

  const row = guardData as GuardRow | null;
  if (!row) return null;

  const { data: credData } = await supabase
    .from("credentials")
    .select("id, type, identifier, expires_on")
    .eq("guard_id", guardId)
    .order("expires_on", { ascending: true });

  const guard: GuardDetail = {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    middleName: row.middle_name,
    employeeNo: row.employee_no,
    phone: row.phone,
    email: row.email,
    status: row.status,
    sssNo: row.sss_no,
    philhealthNo: row.philhealth_no,
    pagibigNo: row.pagibig_no,
    tin: row.tin,
    dateHired: row.date_hired,
  };

  const now = new Date();
  const credentials: CredentialView[] = (
    (credData ?? []) as Pick<CredentialRow, "id" | "type" | "identifier" | "expires_on">[]
  ).map((c) => ({
    id: c.id,
    type: c.type,
    identifier: c.identifier,
    expiresOn: c.expires_on,
    status: complianceStatus(c.expires_on, now),
    phrase: expiryPhrase(c.expires_on, now),
  }));

  return { guard, credentials };
}
