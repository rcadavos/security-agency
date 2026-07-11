"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { SeverityBadge } from "@/components/severity-badge";
import { queryKeys } from "@/lib/query-keys";
import { fetchIncidents } from "@/lib/server/reads";
import { INCIDENT_SEVERITY_LABELS } from "@/lib/constants";
import type { IncidentListItem } from "@/lib/queries";

const columns: ColumnDef<IncidentListItem>[] = [
  {
    accessorKey: "occurredAt",
    meta: { label: "When" },
    enableHiding: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="When" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-muted-foreground tabular-nums">
        {format(parseISO(row.original.occurredAt), "MMM d, yyyy h:mm a")}
      </span>
    ),
  },
  {
    accessorKey: "title",
    meta: { label: "Incident" },
    enableHiding: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Incident" />,
    cell: ({ row }) => (
      <Link
        href={`/incidents/${row.original.id}`}
        className="font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {row.original.title}
      </Link>
    ),
  },
  {
    id: "severity",
    accessorFn: (row) => INCIDENT_SEVERITY_LABELS[row.severity],
    meta: { label: "Severity" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Severity" />,
    cell: ({ row }) => <SeverityBadge severity={row.original.severity} />,
  },
  {
    id: "guard",
    accessorFn: (row) => row.guardName ?? "",
    meta: { label: "Guard" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Guard" />,
    cell: ({ row }) =>
      row.original.guardId && row.original.guardName ? (
        <Link
          href={`/guards/${row.original.guardId}`}
          className="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {row.original.guardName}
        </Link>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    id: "post",
    accessorFn: (row) => row.postName ?? "",
    meta: { label: "Post" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Post" />,
    cell: ({ row }) =>
      row.original.postId && row.original.postName ? (
        <Link
          href={`/posts/${row.original.postId}`}
          className="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {row.original.postName}
        </Link>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
];

export function IncidentsTable({ initialData }: { initialData: IncidentListItem[] }) {
  const { data } = useQuery({
    queryKey: queryKeys.incidents,
    queryFn: () => fetchIncidents(),
    initialData,
  });

  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Search incidents…"
      caption="Incident Log"
      emptyMessage="No incidents match your search."
    />
  );
}
