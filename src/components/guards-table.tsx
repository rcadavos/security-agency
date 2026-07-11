"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { queryKeys } from "@/lib/query-keys";
import { fetchGuards } from "@/lib/server/reads";
import type { GuardWithStatus } from "@/lib/queries";

const GUARD_STATUS_LABEL: Record<string, string> = {
  active: "Active",
  on_leave: "On Leave",
  inactive: "Inactive",
  terminated: "Terminated",
};

const columns: ColumnDef<GuardWithStatus>[] = [
  {
    accessorKey: "name",
    meta: { label: "Name" },
    enableHiding: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Name" />,
    cell: ({ row }) => (
      <Link
        href={`/guards/${row.original.id}`}
        className="font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {row.original.name}
      </Link>
    ),
  },
  {
    accessorKey: "employeeNo",
    meta: { label: "Employee No." },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Employee No." />
    ),
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.employeeNo ?? "—"}</span>
    ),
  },
  {
    accessorKey: "status",
    meta: { label: "Status" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge variant="secondary">
        {GUARD_STATUS_LABEL[row.original.status] ?? row.original.status}
      </Badge>
    ),
  },
  {
    id: "credentials",
    accessorFn: (row) => row.credentialCount,
    meta: { label: "Credentials" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Credentials" />
    ),
    cell: ({ row }) => {
      const g = row.original;
      if (g.credentialCount === 0) {
        return <span className="text-sm text-muted-foreground">None</span>;
      }
      return (
        <span className="inline-flex items-center gap-2">
          <span className="text-sm tabular-nums">{g.credentialCount}</span>
          {g.worstStatus ? <StatusBadge status={g.worstStatus} /> : null}
        </span>
      );
    },
  },
  {
    accessorKey: "nextExpiry",
    meta: { label: "Next Expiry" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Next Expiry" />
    ),
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-muted-foreground">
        {row.original.nextExpiry
          ? format(parseISO(row.original.nextExpiry), "MMM d, yyyy")
          : "—"}
      </span>
    ),
  },
];

export function GuardsTable({ initialData }: { initialData: GuardWithStatus[] }) {
  const { data } = useQuery({
    queryKey: queryKeys.guards,
    queryFn: () => fetchGuards(),
    initialData,
  });

  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Search guards…"
      caption="Guard Roster"
      emptyMessage="No guards match your search."
    />
  );
}
