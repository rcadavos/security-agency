import type {
  GuardStatus,
  CredentialTypeValue,
  PlatformRole,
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
