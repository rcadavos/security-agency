import Link from "next/link";
import type { Metadata } from "next";
import { Plus, ClipboardList } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { listDdos } from "@/lib/queries";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DdoTable } from "@/components/ddo-table";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Duty Detail Orders" };

export default async function DdoPage() {
  const { agency } = await requireAgency();
  const ddos = await listDdos(agency.id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Duty Detail Orders</h1>
          <p className="text-sm text-muted-foreground">
            {ddos.length} duty order{ddos.length === 1 ? "" : "s"} on record.
          </p>
        </div>
        <Link
          href="/ddo/new"
          className={cn(buttonVariants({ size: "lg" }), "gap-2")}
        >
          <Plus className="size-4" aria-hidden />
          New Duty Order
        </Link>
      </header>

      {ddos.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg bg-muted/40 px-4 py-12 text-center">
              <ClipboardList className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-2 font-medium">No duty orders yet</p>
              <p className="text-sm text-muted-foreground">
                A Duty Detail Order (DDO) deploys guards to posts for a client or
                for internal use.
              </p>
              <Link
                href="/ddo/new"
                className={cn(buttonVariants(), "mt-4 gap-2")}
              >
                <Plus className="size-4" aria-hidden />
                New Duty Order
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <DdoTable initialData={ddos} />
      )}
    </div>
  );
}
