"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { DdoStatusBadge } from "@/components/ddo-status-badge";
import { queryKeys } from "@/lib/query-keys";
import { fetchDdos } from "@/lib/server/reads";
import type { DdoListItem } from "@/lib/queries";

function ddoLabel(d: DdoListItem): string {
  return d.reference || d.title || "Untitled order";
}

const columns: ColumnDef<DdoListItem>[] = [
  {
    id: "order",
    accessorFn: (row) => ddoLabel(row),
    meta: { label: "Order" },
    enableHiding: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Order" />,
    cell: ({ row }) => (
      <Link
        href={`/ddo/${row.original.id}`}
        className="font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {ddoLabel(row.original)}
      </Link>
    ),
  },
  {
    id: "client",
    accessorFn: (row) => row.clientName ?? "Internal",
    meta: { label: "Client" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Client" />,
    cell: ({ row }) =>
      row.original.type === "internal" || !row.original.clientName ? (
        <Badge variant="secondary">Internal</Badge>
      ) : (
        <span>{row.original.clientName}</span>
      ),
  },
  {
    accessorKey: "status",
    meta: { label: "Status" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => <DdoStatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "effectiveFrom",
    meta: { label: "Effective" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Effective" />
    ),
    cell: ({ row }) => {
      const from = format(parseISO(row.original.effectiveFrom), "MMM d, yyyy");
      const to = row.original.effectiveTo
        ? format(parseISO(row.original.effectiveTo), "MMM d, yyyy")
        : null;
      return (
        <span className="whitespace-nowrap text-muted-foreground">
          {to ? `${from} – ${to}` : `${from} →`}
        </span>
      );
    },
  },
  {
    id: "assignments",
    accessorFn: (row) => row.assignmentCount,
    meta: { label: "Assignments" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Assignments" />
    ),
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.assignmentCount}</span>
    ),
  },
];

export function DdoTable({ initialData }: { initialData: DdoListItem[] }) {
  const { data } = useQuery({
    queryKey: queryKeys.ddos,
    queryFn: () => fetchDdos(),
    initialData,
  });

  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Search duty orders…"
      caption="Duty Detail Orders"
      emptyMessage="No duty orders match your search."
    />
  );
}
