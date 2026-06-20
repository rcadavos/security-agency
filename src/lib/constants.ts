/**
 * Enum value tuples mirroring the Postgres enums in
 * supabase/migrations/0001_init.sql. Dependency-free so both client and server
 * modules (validation, forms) can import them.
 */
export const GUARD_STATUSES = [
  "active",
  "on_leave",
  "inactive",
  "terminated",
] as const;

export const CREDENTIAL_TYPES = [
  "lisg",
  "nbi_clearance",
  "police_clearance",
  "drug_test",
  "neuro_test",
  "medical_cert",
  "sbt_training",
  "inservice_training",
  "firearm_license",
  "other",
] as const;

export type GuardStatus = (typeof GUARD_STATUSES)[number];
export type CredentialTypeValue = (typeof CREDENTIAL_TYPES)[number];

/** Platform-level role (distinct from future agency-membership roles). */
export const PLATFORM_ROLES = ["user", "superadmin"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];
