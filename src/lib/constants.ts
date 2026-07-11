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

export const DDO_TYPES = ["client", "internal"] as const;
export const DDO_STATUSES = [
  "draft",
  "active",
  "completed",
  "cancelled",
] as const;
export const INCIDENT_SEVERITIES = [
  "low",
  "medium",
  "high",
  "critical",
] as const;

export type GuardStatus = (typeof GUARD_STATUSES)[number];
export type CredentialTypeValue = (typeof CREDENTIAL_TYPES)[number];
export type DdoType = (typeof DDO_TYPES)[number];
export type DdoStatus = (typeof DDO_STATUSES)[number];
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];

/** Platform-level role (distinct from future agency-membership roles). */
export const PLATFORM_ROLES = ["user", "superadmin"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

/* ----------------------------------------------------------------- labels
 * Human labels + badge classes for the new modules. Kept here (dependency-free)
 * so list, detail, and form views all read from one source and never diverge.
 * Badge palette follows DESIGN.md's semantic ramp — yellow stays reserved for
 * CTAs/brand, never status. */

export const GUARD_STATUS_LABELS: Record<GuardStatus, string> = {
  active: "Active",
  on_leave: "On Leave",
  inactive: "Inactive",
  terminated: "Terminated",
};

export const DDO_TYPE_LABELS: Record<DdoType, string> = {
  client: "Client",
  internal: "Internal",
};

export const DDO_STATUS_LABELS: Record<DdoStatus, string> = {
  draft: "Draft",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const DDO_STATUS_BADGE_CLASSES: Record<DdoStatus, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  active: "bg-success/10 text-success border-success/30",
  completed: "bg-muted text-muted-foreground border-border",
  cancelled: "bg-danger/10 text-danger border-danger/30",
};

export const INCIDENT_SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const INCIDENT_SEVERITY_BADGE_CLASSES: Record<IncidentSeverity, string> = {
  low: "bg-muted text-muted-foreground border-border",
  medium: "bg-warning/10 text-warning border-warning/30",
  high: "bg-urgent/10 text-urgent border-urgent/30",
  critical: "bg-danger/10 text-danger border-danger/30",
};
