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
  listClients,
  getClient,
  listPosts,
  getPost,
  listDdos,
  getDdo,
  listIncidents,
  getIncident,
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

export async function fetchClients() {
  const { agency } = await requireAgency();
  return listClients(agency.id);
}

export async function fetchClient(id: string) {
  const { agency } = await requireAgency();
  return getClient(agency.id, id);
}

export async function fetchPosts() {
  const { agency } = await requireAgency();
  return listPosts(agency.id);
}

export async function fetchPost(id: string) {
  const { agency } = await requireAgency();
  return getPost(agency.id, id);
}

export async function fetchDdos() {
  const { agency } = await requireAgency();
  return listDdos(agency.id);
}

export async function fetchDdo(id: string) {
  const { agency } = await requireAgency();
  return getDdo(agency.id, id);
}

export async function fetchIncidents() {
  const { agency } = await requireAgency();
  return listIncidents(agency.id);
}

export async function fetchIncident(id: string) {
  const { agency } = await requireAgency();
  return getIncident(agency.id, id);
}
