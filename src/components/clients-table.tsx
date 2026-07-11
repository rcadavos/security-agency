"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { queryKeys } from "@/lib/query-keys";
import { fetchClients } from "@/lib/server/reads";
import { formatPeso } from "@/lib/utils";
import type { ClientListItem } from "@/lib/queries";

const columns: ColumnDef<ClientListItem>[] = [
  {
    accessorKey: "name",
    meta: { label: "Client" },
    enableHiding: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Client" />,
    cell: ({ row }) => (
      <Link
        href={`/clients/${row.original.id}`}
        className="font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {row.original.name}
      </Link>
    ),
  },
  {
    accessorKey: "contactName",
    meta: { label: "Contact" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Contact" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.contactName ?? "—"}</span>
    ),
  },
  {
    accessorKey: "contactPhone",
    meta: { label: "Phone" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Phone" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground tabular-nums">
        {row.original.contactPhone ?? "—"}
      </span>
    ),
  },
  {
    id: "postCount",
    accessorFn: (row) => row.postCount,
    meta: { label: "Posts" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Posts" />,
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.postCount}</span>
    ),
  },
  {
    id: "ratePerGuardDay",
    accessorFn: (row) => row.ratePerGuardDay ?? 0,
    meta: { label: "Rate / Guard-Day" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Rate / Guard-Day" />
    ),
    cell: ({ row }) => (
      <span className="font-mono tabular-nums">
        {formatPeso(row.original.ratePerGuardDay)}
      </span>
    ),
  },
];

export function ClientsTable({ initialData }: { initialData: ClientListItem[] }) {
  const { data } = useQuery({
    queryKey: queryKeys.clients,
    queryFn: () => fetchClients(),
    initialData,
  });

  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Search clients…"
      caption="Clients"
      emptyMessage="No clients match your search."
    />
  );
}
