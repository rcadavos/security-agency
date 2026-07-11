import Link from "next/link";
import type { Metadata } from "next";
import { Plus, Building2 } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { listClients } from "@/lib/queries";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ClientsTable } from "@/components/clients-table";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage() {
  const { agency } = await requireAgency();
  const clients = await listClients(agency.id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">
            {clients.length} client{clients.length === 1 ? "" : "s"} on record.
          </p>
        </div>
        <Link
          href="/clients/new"
          className={cn(buttonVariants({ size: "lg" }), "gap-2")}
        >
          <Plus className="size-4" aria-hidden />
          Add Client
        </Link>
      </header>

      {clients.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg bg-muted/40 px-4 py-12 text-center">
              <Building2 className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-2 font-medium">No clients yet</p>
              <p className="text-sm text-muted-foreground">
                Add a client to start creating posts and duty detail orders.
              </p>
              <Link
                href="/clients/new"
                className={cn(buttonVariants(), "mt-4 gap-2")}
              >
                <Plus className="size-4" aria-hidden />
                Add Client
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <ClientsTable initialData={clients} />
      )}
    </div>
  );
}
