import type {
  GuardStatus,
  CredentialTypeValue,
  PlatformRole,
  DdoType,
  DdoStatus,
  IncidentSeverity,
} from "@/lib/constants";

/**
 * Row shapes as returned by Supabase / PostgREST (snake_case columns).
 * Query helpers in src/lib/queries.ts map these into the camelCase domain
 * types the UI consumes.
 */
export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: PlatformRole;
  created_at: string;
  updated_at: string;
};

export type Agency = {
  id: string;
  owner_user_id: string;
  name: string;
  lto_number: string | null;
  lto_expiry: string | null;
  padpao_number: string | null;
  created_at: string;
  updated_at: string;
};

export type GuardRow = {
  id: string;
  agency_id: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  employee_no: string | null;
  phone: string | null;
  email: string | null;
  status: GuardStatus;
  sss_no: string | null;
  philhealth_no: string | null;
  pagibig_no: string | null;
  tin: string | null;
  date_hired: string | null;
  created_at: string;
  updated_at: string;
};

export type CredentialRow = {
  id: string;
  agency_id: string;
  guard_id: string;
  type: CredentialTypeValue;
  identifier: string | null;
  issued_on: string | null;
  expires_on: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

// PostgREST serializes numeric columns as strings to preserve precision; the
// query helpers coerce them to numbers for the camelCase domain types.
export type ClientRow = {
  id: string;
  agency_id: string;
  name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  rate_per_guard_day: number | string | null;
  created_at: string;
  updated_at: string;
};

export type PostRow = {
  id: string;
  agency_id: string;
  client_id: string | null;
  name: string;
  location: string | null;
  geo_lat: number | string | null;
  geo_lng: number | string | null;
  geofence_radius_m: number | string | null;
  rate_per_guard_day: number | string | null;
  created_at: string;
  updated_at: string;
};

export type DutyDetailOrderRow = {
  id: string;
  agency_id: string;
  type: DdoType;
  client_id: string | null;
  reference: string | null;
  title: string | null;
  effective_from: string;
  effective_to: string | null;
  status: DdoStatus;
  created_at: string;
  updated_at: string;
};

export type DutyDetailRow = {
  id: string;
  agency_id: string;
  ddo_id: string;
  guard_id: string;
  post_id: string;
  shift_start: string | null;
  shift_end: string | null;
  date_from: string;
  date_to: string | null;
  created_at: string;
};

export type IncidentRow = {
  id: string;
  agency_id: string;
  guard_id: string | null;
  post_id: string | null;
  occurred_at: string;
  severity: IncidentSeverity;
  title: string;
  description: string | null;
  created_at: string;
};
