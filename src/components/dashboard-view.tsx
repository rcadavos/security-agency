"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { ShieldAlert, ShieldCheck, Clock, CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { CREDENTIAL_LABELS } from "@/lib/compliance";
import { queryKeys } from "@/lib/query-keys";
import { fetchDashboard } from "@/lib/server/reads";
import type { AtRiskCredential, DashboardData } from "@/lib/queries";

function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "danger" | "urgent" | "warning" | "success";
}) {
  const toneClasses: Record<string, string> = {
    default: "text-muted-foreground",
    danger: "text-danger",
    urgent: "text-urgent",
    warning: "text-warning",
    success: "text-success",
  };
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-2 p-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums tracking-tight">
            {value}
          </p>
          {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        <Icon className={cn("size-5 shrink-0", toneClasses[tone])} />
      </CardContent>
    </Card>
  );
}

const columns: ColumnDef<AtRiskCredential>[] = [
  {
    accessorKey: "guardName",
    meta: { label: "Guard" },
    enableHiding: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Guard" />,
    cell: ({ row }) => (
      <Link
        href={`/guards/${row.original.guardId}`}
        className="font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {row.original.guardName}
      </Link>
    ),
  },
  {
    id: "credential",
    accessorFn: (row) => CREDENTIAL_LABELS[row.type],
    meta: { label: "Credential" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Credential" />
    ),
    cell: ({ row }) => CREDENTIAL_LABELS[row.original.type],
  },
  {
    accessorKey: "status",
    meta: { label: "Status" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "expiresOn",
    meta: { label: "Expiry" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Expiry" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        <span className="block">
          {format(parseISO(row.original.expiresOn), "MMM d, yyyy")}
        </span>
        <span className="text-xs text-muted-foreground">
          {row.original.phrase}
        </span>
      </span>
    ),
  },
];

export function DashboardView({
  initialData,
  agencyName,
}: {
  initialData: DashboardData;
  agencyName: string;
}) {
  const { data } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => fetchDashboard(),
    initialData,
  });

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Compliance at a glance for {agencyName}.
        </p>
      </header>

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Active Guards"
          value={data.activeGuardCount}
          hint={`${data.guardCount} total`}
          icon={ShieldCheck}
          tone="success"
        />
        <StatTile
          label="Expired"
          value={data.counts.expired}
          hint="Action required now"
          icon={ShieldAlert}
          tone="danger"
        />
        <StatTile
          label="Expiring This Week"
          value={data.counts.urgent}
          hint="Within 7 days"
          icon={Clock}
          tone="urgent"
        />
        <StatTile
          label="Expiring Soon"
          value={data.counts.soon}
          hint="Within 30 days"
          icon={CalendarClock}
          tone="warning"
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Credentials Needing Attention</CardTitle>
          <CardDescription>
            Expired or expiring within 30 days, most urgent first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.atRisk.length === 0 ? (
            <div className="rounded-lg bg-muted/40 px-4 py-10 text-center">
              <ShieldCheck className="mx-auto size-8 text-success" aria-hidden />
              <p className="mt-2 font-medium">All credentials are current</p>
              <p className="text-sm text-muted-foreground">
                Nothing expires in the next 30 days.
              </p>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={data.atRisk}
              searchPlaceholder="Search credentials…"
              caption="Credentials expired or expiring within 30 days"
              emptyMessage="No credentials match your search."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
