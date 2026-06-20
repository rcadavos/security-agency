import type { Metadata } from "next";
import { requireAgency } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries";
import { DashboardView } from "@/components/dashboard-view";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { agency } = await requireAgency();
  const data = await getDashboardData(agency.id);
  return <DashboardView initialData={data} agencyName={agency.name} />;
}
