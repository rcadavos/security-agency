import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { listClientOptions } from "@/lib/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DdoForm } from "@/components/ddo-form";

export const metadata: Metadata = { title: "New Duty Order" };

export default async function NewDdoPage() {
  const { agency } = await requireAgency();
  const clientOptions = await listClientOptions(agency.id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/ddo"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to duty orders
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>New Duty Detail Order</CardTitle>
          <CardDescription>
            Create the order first; add guard-to-post assignments on the next
            screen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DdoForm clientOptions={clientOptions} />
        </CardContent>
      </Card>
    </div>
  );
}
