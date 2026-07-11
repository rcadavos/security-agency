import { z } from "zod";
import {
  CREDENTIAL_TYPES,
  GUARD_STATUSES,
  DDO_TYPES,
  DDO_STATUSES,
  INCIDENT_SEVERITIES,
} from "@/lib/constants";

/** Treat blank form fields as "absent" rather than empty strings. */
const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const optionalString = z.preprocess(emptyToUndefined, z.string().trim().max(200).optional());
const optionalText = z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional());
const optionalUuid = z.preprocess(emptyToUndefined, z.uuid("Invalid selection.").optional());
const optionalRate = z.preprocess(
  emptyToUndefined,
  z.coerce.number().min(0, "Rate cannot be negative.").max(1_000_000).optional(),
);
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker (YYYY-MM-DD).");
const optionalIsoDate = z.preprocess(emptyToUndefined, isoDate.optional());
const optionalTime = z.preprocess(
  emptyToUndefined,
  z.string().regex(/^\d{2}:\d{2}$/, "Use the time picker (HH:MM).").optional(),
);
const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Use the date & time picker.");

export const guardSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(100),
  lastName: z.string().trim().min(1, "Last name is required.").max(100),
  middleName: optionalString,
  employeeNo: optionalString,
  phone: optionalString,
  email: z.preprocess(emptyToUndefined, z.email("Enter a valid email.").optional()),
  status: z.enum(GUARD_STATUSES).default("active"),
  sssNo: optionalString,
  philhealthNo: optionalString,
  pagibigNo: optionalString,
  tin: optionalString,
  dateHired: optionalIsoDate,
});
export type GuardInput = z.infer<typeof guardSchema>;

export const credentialSchema = z
  .object({
    guardId: z.uuid("Invalid guard."),
    type: z.enum(CREDENTIAL_TYPES),
    identifier: optionalString,
    issuedOn: optionalIsoDate,
    expiresOn: isoDate,
    notes: optionalString,
  })
  .refine(
    (v) => !v.issuedOn || v.issuedOn <= v.expiresOn,
    { path: ["expiresOn"], message: "Expiry must be on or after the issue date." },
  );
export type CredentialInput = z.infer<typeof credentialSchema>;

export const clientSchema = z.object({
  name: z.string().trim().min(1, "Client name is required.").max(150),
  contactName: optionalString,
  contactEmail: z.preprocess(
    emptyToUndefined,
    z.email("Enter a valid email.").optional(),
  ),
  contactPhone: optionalString,
  address: optionalText,
  ratePerGuardDay: optionalRate,
});
export type ClientInput = z.infer<typeof clientSchema>;

export const postSchema = z.object({
  name: z.string().trim().min(1, "Post name is required.").max(150),
  clientId: optionalUuid,
  location: optionalText,
  ratePerGuardDay: optionalRate,
});
export type PostInput = z.infer<typeof postSchema>;

export const ddoSchema = z
  .object({
    type: z.enum(DDO_TYPES).default("client"),
    clientId: optionalUuid,
    reference: optionalString,
    title: optionalString,
    effectiveFrom: isoDate,
    effectiveTo: optionalIsoDate,
    status: z.enum(DDO_STATUSES).default("draft"),
  })
  .refine((v) => v.type !== "client" || !!v.clientId, {
    path: ["clientId"],
    message: "Select a client for a client deployment order.",
  })
  .refine((v) => !v.effectiveTo || v.effectiveTo >= v.effectiveFrom, {
    path: ["effectiveTo"],
    message: "End date must be on or after the start date.",
  });
export type DdoInput = z.infer<typeof ddoSchema>;

export const dutyDetailSchema = z
  .object({
    ddoId: z.uuid("Invalid deployment order."),
    guardId: z.uuid("Select a guard."),
    postId: z.uuid("Select a post."),
    shiftStart: optionalTime,
    shiftEnd: optionalTime,
    dateFrom: isoDate,
    dateTo: optionalIsoDate,
  })
  .refine((v) => !v.dateTo || v.dateTo >= v.dateFrom, {
    path: ["dateTo"],
    message: "End date must be on or after the start date.",
  });
export type DutyDetailInput = z.infer<typeof dutyDetailSchema>;

export const incidentSchema = z.object({
  guardId: optionalUuid,
  postId: optionalUuid,
  occurredAt: localDateTime,
  severity: z.enum(INCIDENT_SEVERITIES).default("low"),
  title: z.string().trim().min(1, "A short title is required.").max(200),
  description: optionalText,
});
export type IncidentInput = z.infer<typeof incidentSchema>;
