"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { queryKeys } from "@/lib/query-keys";
import { fetchPosts } from "@/lib/server/reads";
import { formatPeso } from "@/lib/utils";
import type { PostListItem } from "@/lib/queries";

const columns: ColumnDef<PostListItem>[] = [
  {
    accessorKey: "name",
    meta: { label: "Post" },
    enableHiding: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Post" />,
    cell: ({ row }) => (
      <Link
        href={`/posts/${row.original.id}`}
        className="font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {row.original.name}
      </Link>
    ),
  },
  {
    id: "client",
    accessorFn: (row) => row.clientName ?? "",
    meta: { label: "Client" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Client" />,
    cell: ({ row }) =>
      row.original.clientId && row.original.clientName ? (
        <Link
          href={`/clients/${row.original.clientId}`}
          className="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {row.original.clientName}
        </Link>
      ) : (
        <Badge variant="secondary">Internal</Badge>
      ),
  },
  {
    accessorKey: "location",
    meta: { label: "Location" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Location" />,
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.location ?? "—"}</span>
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

export function PostsTable({ initialData }: { initialData: PostListItem[] }) {
  const { data } = useQuery({
    queryKey: queryKeys.posts,
    queryFn: () => fetchPosts(),
    initialData,
  });

  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Search posts…"
      caption="Posts"
      emptyMessage="No posts match your search."
    />
  );
}
