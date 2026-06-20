"use server";

/**
 * Read-only Server Actions used as TanStack Query `queryFn`s from the client.
 * Each re-resolves the agency (auth + RLS) before delegating to the query
 * helpers, so client refetches are scoped exactly like the initial RSC fetch.
 */
import { requireAgency } from "@/lib/auth";
import {
  getDashboardData,
  listGuardsWithStatus,
  getGuardWithCredentials,
} from "@/lib/queries";

export async function fetchDashboard() {
  const { agency } = await requireAgency();
  return getDashboardData(agency.id);
}

export async function fetchGuards() {
  const { agency } = await requireAgency();
  return listGuardsWithStatus(agency.id);
}

export async function fetchGuard(id: string) {
  const { agency } = await requireAgency();
  return getGuardWithCredentials(agency.id, id);
}
