import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

/** Format a peso amount (₱). Returns an em dash for null/undefined. */
export function formatPeso(value: number | null | undefined): string {
  return value == null ? "—" : peso.format(value);
}
