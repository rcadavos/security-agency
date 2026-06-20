import Link from "next/link";
import type { Metadata } from "next";
import { Plus, Users } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { listGuardsWithStatus } from "@/lib/queries";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GuardsTable } from "@/components/guards-table";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Guards" };

export default async function GuardsPage() {
  const { agency } = await requireAgency();
  const guards = await listGuardsWithStatus(agency.id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Guards</h1>
          <p className="text-sm text-muted-foreground">
            {guards.length} guard{guards.length === 1 ? "" : "s"} on record.
          </p>
        </div>
        <Link
          href="/guards/new"
          className={cn(buttonVariants({ size: "lg" }), "gap-2")}
        >
          <Plus className="size-4" aria-hidden />
          Add guard
        </Link>
      </header>

      {guards.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg bg-muted/40 px-4 py-12 text-center">
              <Users className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-2 font-medium">No guards yet</p>
              <p className="text-sm text-muted-foreground">
                Add your first guard to start tracking their licenses and
                certifications.
              </p>
              <Link
                href="/guards/new"
                className={cn(buttonVariants(), "mt-4 gap-2")}
              >
                <Plus className="size-4" aria-hidden />
                Add guard
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <GuardsTable initialData={guards} />
      )}
    </div>
  );
}
