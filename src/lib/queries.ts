import "server-only";
import { addDays, format } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import type {
  GuardRow,
  CredentialRow,
  ClientRow,
  PostRow,
  DutyDetailOrderRow,
  DutyDetailRow,
  IncidentRow,
} from "@/lib/db-types";
import type {
  DdoType,
  DdoStatus,
  IncidentSeverity,
} from "@/lib/constants";
import {
  complianceStatus,
  expiryPhrase,
  EXPIRY_SOON_DAYS,
  type ComplianceStatus,
  type CredentialType,
} from "@/lib/compliance";

/** Coerce a PostgREST numeric (string|number|null) to number|null. */
const num = (v: number | string | null): number | null =>
  v == null ? null : Number(v);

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

/* =====================================================================
 * Picker option lists — lightweight {value,label} sets for form selects.
 * RSC pages fetch these and pass them as props (no client-side fetching).
 * ===================================================================== */

export type Option = { value: string; label: string };
export type PostOption = Option & { clientId: string | null };

export async function listGuardOptions(agencyId: string): Promise<Option[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("guards")
    .select("id, first_name, last_name")
    .eq("agency_id", agencyId)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true });
  return ((data ?? []) as Pick<GuardRow, "id" | "first_name" | "last_name">[]).map(
    (g) => ({ value: g.id, label: lastFirst(g.last_name, g.first_name) }),
  );
}

export async function listClientOptions(agencyId: string): Promise<Option[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("id, name")
    .eq("agency_id", agencyId)
    .order("name", { ascending: true });
  return ((data ?? []) as Pick<ClientRow, "id" | "name">[]).map((c) => ({
    value: c.id,
    label: c.name,
  }));
}

export async function listPostOptions(agencyId: string): Promise<PostOption[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("id, name, client_id")
    .eq("agency_id", agencyId)
    .order("name", { ascending: true });
  return ((data ?? []) as Pick<PostRow, "id" | "name" | "client_id">[]).map(
    (p) => ({ value: p.id, label: p.name, clientId: p.client_id }),
  );
}

/* =====================================================================
 * Clients
 * ===================================================================== */

export type ClientListItem = {
  id: string;
  name: string;
  contactName: string | null;
  contactPhone: string | null;
  ratePerGuardDay: number | null;
  postCount: number;
};

export async function listClients(agencyId: string): Promise<ClientListItem[]> {
  const supabase = await createClient();
  const [clientRes, postRes] = await Promise.all([
    supabase
      .from("clients")
      .select("*")
      .eq("agency_id", agencyId)
      .order("name", { ascending: true }),
    supabase.from("posts").select("client_id").eq("agency_id", agencyId),
  ]);

  const clients = (clientRes.data ?? []) as ClientRow[];
  const posts = (postRes.data ?? []) as Pick<PostRow, "client_id">[];

  const postCounts = new Map<string, number>();
  for (const p of posts) {
    if (p.client_id) postCounts.set(p.client_id, (postCounts.get(p.client_id) ?? 0) + 1);
  }

  return clients.map((c) => ({
    id: c.id,
    name: c.name,
    contactName: c.contact_name,
    contactPhone: c.contact_phone,
    ratePerGuardDay: num(c.rate_per_guard_day),
    postCount: postCounts.get(c.id) ?? 0,
  }));
}

export type ClientDetail = {
  id: string;
  name: string;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  ratePerGuardDay: number | null;
};

export type ClientWithPosts = {
  client: ClientDetail;
  posts: PostListItem[];
};

export async function getClient(
  agencyId: string,
  clientId: string,
): Promise<ClientWithPosts | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("clients")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("id", clientId)
    .maybeSingle();

  const row = data as ClientRow | null;
  if (!row) return null;

  const { data: postData } = await supabase
    .from("posts")
    .select("*")
    .eq("agency_id", agencyId)
    .eq("client_id", clientId)
    .order("name", { ascending: true });

  const posts = ((postData ?? []) as PostRow[]).map((p) => ({
    id: p.id,
    name: p.name,
    location: p.location,
    clientId: p.client_id,
    clientName: row.name,
    ratePerGuardDay: num(p.rate_per_guard_day),
  }));

  return {
    client: {
      id: row.id,
      name: row.name,
      contactName: row.contact_name,
      contactEmail: row.contact_email,
      contactPhone: row.contact_phone,
      address: row.address,
      ratePerGuardDay: num(row.rate_per_guard_day),
    },
    posts,
  };
}

/* =====================================================================
 * Posts
 * ===================================================================== */

export type PostListItem = {
  id: string;
  name: string;
  location: string | null;
  clientId: string | null;
  clientName: string | null;
  ratePerGuardDay: number | null;
};

type PostJoinRow = PostRow & {
  clients: { name: string } | { name: string }[] | null;
};

const oneOf = <T>(v: T | T[] | null): T | null =>
  Array.isArray(v) ? (v[0] ?? null) : v;

export async function listPosts(agencyId: string): Promise<PostListItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("*, clients(name)")
    .eq("agency_id", agencyId)
    .order("name", { ascending: true });

  return ((data ?? []) as PostJoinRow[]).map((p) => {
    const client = oneOf(p.clients);
    return {
      id: p.id,
      name: p.name,
      location: p.location,
      clientId: p.client_id,
      clientName: client?.name ?? null,
      ratePerGuardDay: num(p.rate_per_guard_day),
    };
  });
}

export type PostDetail = PostListItem;

export async function getPost(
  agencyId: string,
  postId: string,
): Promise<PostDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select("*, clients(name)")
    .eq("agency_id", agencyId)
    .eq("id", postId)
    .maybeSingle();

  const row = data as PostJoinRow | null;
  if (!row) return null;
  const client = oneOf(row.clients);
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    clientId: row.client_id,
    clientName: client?.name ?? null,
    ratePerGuardDay: num(row.rate_per_guard_day),
  };
}

/* =====================================================================
 * Duty Detail Orders (DDO)
 * ===================================================================== */

export type DdoListItem = {
  id: string;
  reference: string | null;
  title: string | null;
  type: DdoType;
  status: DdoStatus;
  clientId: string | null;
  clientName: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  assignmentCount: number;
};

type DdoJoinRow = DutyDetailOrderRow & {
  clients: { name: string } | { name: string }[] | null;
};

export async function listDdos(agencyId: string): Promise<DdoListItem[]> {
  const supabase = await createClient();
  const [ddoRes, detailRes] = await Promise.all([
    supabase
      .from("duty_detail_orders")
      .select("*, clients(name)")
      .eq("agency_id", agencyId)
      .order("effective_from", { ascending: false }),
    supabase.from("duty_details").select("ddo_id").eq("agency_id", agencyId),
  ]);

  const counts = new Map<string, number>();
  for (const d of (detailRes.data ?? []) as Pick<DutyDetailRow, "ddo_id">[]) {
    counts.set(d.ddo_id, (counts.get(d.ddo_id) ?? 0) + 1);
  }

  return ((ddoRes.data ?? []) as DdoJoinRow[]).map((d) => {
    const client = oneOf(d.clients);
    return {
      id: d.id,
      reference: d.reference,
      title: d.title,
      type: d.type,
      status: d.status,
      clientId: d.client_id,
      clientName: client?.name ?? null,
      effectiveFrom: d.effective_from,
      effectiveTo: d.effective_to,
      assignmentCount: counts.get(d.id) ?? 0,
    };
  });
}

export type DdoDetail = {
  id: string;
  type: DdoType;
  status: DdoStatus;
  clientId: string | null;
  clientName: string | null;
  reference: string | null;
  title: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
};

export type DutyDetailView = {
  id: string;
  guardId: string;
  guardName: string;
  postId: string;
  postName: string;
  shiftStart: string | null;
  shiftEnd: string | null;
  dateFrom: string;
  dateTo: string | null;
};

export type DdoWithAssignments = {
  ddo: DdoDetail;
  assignments: DutyDetailView[];
};

type DutyDetailJoinRow = DutyDetailRow & {
  guards: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  posts: { name: string } | { name: string }[] | null;
};

export async function getDdo(
  agencyId: string,
  ddoId: string,
): Promise<DdoWithAssignments | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("duty_detail_orders")
    .select("*, clients(name)")
    .eq("agency_id", agencyId)
    .eq("id", ddoId)
    .maybeSingle();

  const row = data as DdoJoinRow | null;
  if (!row) return null;
  const client = oneOf(row.clients);

  const { data: detailData } = await supabase
    .from("duty_details")
    .select("*, guards(first_name, last_name), posts(name)")
    .eq("agency_id", agencyId)
    .eq("ddo_id", ddoId)
    .order("date_from", { ascending: true });

  const assignments: DutyDetailView[] = ((detailData ?? []) as DutyDetailJoinRow[]).map(
    (d) => {
      const g = oneOf(d.guards);
      const p = oneOf(d.posts);
      return {
        id: d.id,
        guardId: d.guard_id,
        guardName: g ? lastFirst(g.last_name, g.first_name) : "Unknown",
        postId: d.post_id,
        postName: p?.name ?? "Unknown",
        shiftStart: d.shift_start,
        shiftEnd: d.shift_end,
        dateFrom: d.date_from,
        dateTo: d.date_to,
      };
    },
  );

  return {
    ddo: {
      id: row.id,
      type: row.type,
      status: row.status,
      clientId: row.client_id,
      clientName: client?.name ?? null,
      reference: row.reference,
      title: row.title,
      effectiveFrom: row.effective_from,
      effectiveTo: row.effective_to,
    },
    assignments,
  };
}

/* =====================================================================
 * Incidents
 * ===================================================================== */

export type IncidentListItem = {
  id: string;
  title: string;
  severity: IncidentSeverity;
  occurredAt: string;
  guardId: string | null;
  guardName: string | null;
  postId: string | null;
  postName: string | null;
};

type IncidentJoinRow = IncidentRow & {
  guards: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
  posts: { name: string } | { name: string }[] | null;
};

export async function listIncidents(agencyId: string): Promise<IncidentListItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("incidents")
    .select("*, guards(first_name, last_name), posts(name)")
    .eq("agency_id", agencyId)
    .order("occurred_at", { ascending: false });

  return ((data ?? []) as IncidentJoinRow[]).map((i) => {
    const g = oneOf(i.guards);
    const p = oneOf(i.posts);
    return {
      id: i.id,
      title: i.title,
      severity: i.severity,
      occurredAt: i.occurred_at,
      guardId: i.guard_id,
      guardName: g ? lastFirst(g.last_name, g.first_name) : null,
      postId: i.post_id,
      postName: p?.name ?? null,
    };
  });
}

export type IncidentDetail = {
  id: string;
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  occurredAt: string;
  guardId: string | null;
  guardName: string | null;
  postId: string | null;
  postName: string | null;
};

export async function getIncident(
  agencyId: string,
  incidentId: string,
): Promise<IncidentDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("incidents")
    .select("*, guards(first_name, last_name), posts(name)")
    .eq("agency_id", agencyId)
    .eq("id", incidentId)
    .maybeSingle();

  const row = data as IncidentJoinRow | null;
  if (!row) return null;
  const g = oneOf(row.guards);
  const p = oneOf(row.posts);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    severity: row.severity,
    occurredAt: row.occurred_at,
    guardId: row.guard_id,
    guardName: g ? lastFirst(g.last_name, g.first_name) : null,
    postId: row.post_id,
    postName: p?.name ?? null,
  };
}
