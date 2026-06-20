"use client";

import { useTransition } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { CREDENTIAL_LABELS } from "@/lib/compliance";
import { queryKeys } from "@/lib/query-keys";
import { fetchGuard } from "@/lib/server/reads";
import { deleteCredential } from "@/app/(app)/guards/actions";
import type { CredentialView, GuardWithCredentials } from "@/lib/queries";

function DeleteCredentialButton({
  credentialId,
  guardId,
  label,
}: {
  credentialId: string;
  guardId: string;
  label: string;
}) {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      aria-label={`Delete ${label}`}
      onClick={() =>
        startTransition(async () => {
          await deleteCredential(credentialId, guardId);
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: queryKeys.guard(guardId) }),
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
          ]);
          toast.success("Credential removed");
        })
      }
    >
      <Trash2 className="size-4 text-danger" aria-hidden />
    </Button>
  );
}

function buildColumns(guardId: string): ColumnDef<CredentialView>[] {
  return [
    {
      id: "credential",
      accessorFn: (row) => CREDENTIAL_LABELS[row.type],
      meta: { label: "Credential" },
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Credential" />
      ),
      cell: ({ row }) => (
        <span className="font-medium">{CREDENTIAL_LABELS[row.original.type]}</span>
      ),
    },
    {
      accessorKey: "identifier",
      meta: { label: "No." },
      header: ({ column }) => <DataTableColumnHeader column={column} title="No." />,
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.identifier ?? "—"}</span>
      ),
    },
    {
      id: "status",
      accessorFn: (row) => row.status,
      meta: { label: "Status" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Status" />
      ),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "expiresOn",
      meta: { label: "Expiry" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Expiry" />
      ),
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
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="text-right">
          <DeleteCredentialButton
            credentialId={row.original.id}
            guardId={guardId}
            label={CREDENTIAL_LABELS[row.original.type]}
          />
        </div>
      ),
    },
  ];
}

export function CredentialsTable({
  guardId,
  initialData,
}: {
  guardId: string;
  initialData: GuardWithCredentials;
}) {
  const { data } = useQuery({
    queryKey: queryKeys.guard(guardId),
    queryFn: () => fetchGuard(guardId),
    initialData,
  });

  const credentials = data?.credentials ?? [];

  if (credentials.length === 0) {
    return (
      <p className="rounded-lg bg-muted/40 px-4 py-8 text-center text-sm text-muted-foreground">
        No credentials yet. Add one below to start expiry tracking.
      </p>
    );
  }

  return (
    <DataTable
      columns={buildColumns(guardId)}
      data={credentials}
      searchPlaceholder="Search credentials…"
      caption="Licenses and certifications"
      pageSize={8}
      emptyMessage="No credentials match your search."
    />
  );
}
