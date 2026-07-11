/**
 * Shared form-action result shape. Kept out of any `"use server"` file because
 * those may only export async functions — not types or constants.
 */
export type FormState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  /** On success, the client navigates here (after invalidating queries). */
  redirectTo?: string;
};

export const EMPTY_FORM_STATE: FormState = { ok: false };
