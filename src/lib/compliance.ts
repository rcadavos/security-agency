import { differenceInCalendarDays, parseISO } from "date-fns";

/**
 * Compliance status ramp for credential expiries. The thresholds (30 / 7 / 1
 * days) are the product's core alerting windows — see DESIGN.md status colors.
 */
export type ComplianceStatus = "expired" | "urgent" | "soon" | "valid";

/** Window thresholds in days. */
export const EXPIRY_URGENT_DAYS = 7;
export const EXPIRY_SOON_DAYS = 30;

// Mirrors the `credential_type` pgEnum in src/db/schema.ts. Kept as a standalone
// literal union so this module (imported by client components) stays free of any
// Drizzle/server imports.
export type CredentialType =
  | "lisg"
  | "nbi_clearance"
  | "police_clearance"
  | "drug_test"
  | "neuro_test"
  | "medical_cert"
  | "sbt_training"
  | "inservice_training"
  | "firearm_license"
  | "other";

/** Human labels for credential types (PH security industry terms). */
export const CREDENTIAL_LABELS: Record<CredentialType, string> = {
  lisg: "LISG (License to Exercise Security Profession)",
  nbi_clearance: "NBI Clearance",
  police_clearance: "Police Clearance",
  drug_test: "Drug Test",
  neuro_test: "Neuro-Psychiatric Test",
  medical_cert: "Medical Certificate",
  sbt_training: "Basic Security Training",
  inservice_training: "In-Service Training",
  firearm_license: "Firearm License",
  other: "Other",
};

export const STATUS_LABELS: Record<ComplianceStatus, string> = {
  expired: "Expired",
  urgent: "Expiring this week",
  soon: "Expiring soon",
  valid: "Valid",
};

/** Tailwind classes per status, sourced from the DESIGN.md compliance ramp. */
export const STATUS_BADGE_CLASSES: Record<ComplianceStatus, string> = {
  expired: "bg-danger/10 text-danger border-danger/30",
  urgent: "bg-urgent/10 text-urgent border-urgent/30",
  soon: "bg-warning/10 text-warning border-warning/30",
  valid: "bg-success/10 text-success border-success/30",
};

/** Normalize a stored date (string `YYYY-MM-DD` or Date) to a Date. */
function toDate(value: string | Date): Date {
  return typeof value === "string" ? parseISO(value) : value;
}

/**
 * Days until expiry relative to `now` (negative = already expired).
 * Calendar-day based so "expires today" reads as 0, not a fractional value.
 */
export function daysUntil(expiresOn: string | Date, now: Date = new Date()): number {
  return differenceInCalendarDays(toDate(expiresOn), now);
}

export function complianceStatus(
  expiresOn: string | Date,
  now: Date = new Date(),
): ComplianceStatus {
  const days = daysUntil(expiresOn, now);
  if (days < 0) return "expired";
  if (days <= EXPIRY_URGENT_DAYS) return "urgent";
  if (days <= EXPIRY_SOON_DAYS) return "soon";
  return "valid";
}

/** A guard credential is "at risk" if expired or within the 30-day window. */
export function isAtRisk(expiresOn: string | Date, now: Date = new Date()): boolean {
  const s = complianceStatus(expiresOn, now);
  return s !== "valid";
}

/** Short human phrase, e.g. "expired 3 days ago" / "expires in 5 days". */
export function expiryPhrase(expiresOn: string | Date, now: Date = new Date()): string {
  const days = daysUntil(expiresOn, now);
  if (days < 0) {
    const n = Math.abs(days);
    return `expired ${n} day${n === 1 ? "" : "s"} ago`;
  }
  if (days === 0) return "expires today";
  return `expires in ${days} day${days === 1 ? "" : "s"}`;
}
