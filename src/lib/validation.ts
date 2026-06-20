import { z } from "zod";
import { CREDENTIAL_TYPES, GUARD_STATUSES } from "@/lib/constants";

/** Treat blank form fields as "absent" rather than empty strings. */
const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const optionalString = z.preprocess(emptyToUndefined, z.string().trim().max(200).optional());
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker (YYYY-MM-DD).");
const optionalIsoDate = z.preprocess(emptyToUndefined, isoDate.optional());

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
