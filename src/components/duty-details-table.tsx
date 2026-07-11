"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { queryKeys } from "@/lib/query-keys";
import { fetchDdo } from "@/lib/server/reads";
import { deleteDutyDetail } from "@/app/(app)/ddo/actions";
import type { DutyDetailView, DdoWithAssignments } from "@/lib/queries";

/** Postgres `time` comes back as HH:MM:SS — trim to HH:MM. */
const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);

function shiftLabel(start: string | null, end: string | null): string {
  const s = hhmm(start);
  const e = hhmm(end);
  if (s && e) return `${s} – ${e}`;
  if (s) return `from ${s}`;
  if (e) return `until ${e}`;
  return "—";
}

function dateRange(from: string, to: string | null): string {
  const f = format(parseISO(from), "MMM d, yyyy");
  return to ? `${f} – ${format(parseISO(to), "MMM d, yyyy")}` : `${f} →`;
}

function DeleteAssignmentButton({
  detailId,
  ddoId,
  label,
}: {
  detailId: string;
  ddoId: string;
  label: string;
}) {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      aria-label={`Remove ${label}`}
      onClick={() =>
        startTransition(async () => {
          await deleteDutyDetail(detailId, ddoId);
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: queryKeys.ddo(ddoId) }),
            queryClient.invalidateQueries({ queryKey: queryKeys.ddos }),
          ]);
          toast.success("Assignment removed");
        })
      }
    >
      <Trash2 className="size-4 text-danger" aria-hidden />
    </Button>
  );
}

function buildColumns(ddoId: string): ColumnDef<DutyDetailView>[] {
  return [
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
      accessorKey: "postName",
      meta: { label: "Post" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Post" />,
      cell: ({ row }) => (
        <Link
          href={`/posts/${row.original.postId}`}
          className="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {row.original.postName}
        </Link>
      ),
    },
    {
      id: "shift",
      accessorFn: (row) => shiftLabel(row.shiftStart, row.shiftEnd),
      meta: { label: "Shift" },
      enableSorting: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Shift" />,
      cell: ({ row }) => (
        <span className="whitespace-nowrap tabular-nums">
          {shiftLabel(row.original.shiftStart, row.original.shiftEnd)}
        </span>
      ),
    },
    {
      accessorKey: "dateFrom",
      meta: { label: "Dates" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Dates" />,
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {dateRange(row.original.dateFrom, row.original.dateTo)}
        </span>
      ),
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="text-right">
          <DeleteAssignmentButton
            detailId={row.original.id}
            ddoId={ddoId}
            label={`${row.original.guardName} at ${row.original.postName}`}
          />
        </div>
      ),
    },
  ];
}

export function DutyDetailsTable({
  ddoId,
  initialData,
}: {
  ddoId: string;
  initialData: DdoWithAssignments;
}) {
  const { data } = useQuery({
    queryKey: queryKeys.ddo(ddoId),
    queryFn: () => fetchDdo(ddoId),
    initialData,
  });

  const assignments = data?.assignments ?? [];

  if (assignments.length === 0) {
    return (
      <p className="rounded-lg bg-muted/40 px-4 py-8 text-center text-sm text-muted-foreground">
        No assignments yet. Add one to deploy a guard to a post.
      </p>
    );
  }

  return (
    <DataTable
      columns={buildColumns(ddoId)}
      data={assignments}
      searchPlaceholder="Search assignments…"
      caption="Guard Assignments"
      pageSize={8}
      emptyMessage="No assignments match your search."
    />
  );
}
