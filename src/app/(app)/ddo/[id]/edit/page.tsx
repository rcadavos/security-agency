import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getDdo, listClientOptions } from "@/lib/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DdoForm } from "@/components/ddo-form";

export const metadata: Metadata = { title: "Edit Duty Order" };

export default async function EditDdoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const [data, clientOptions] = await Promise.all([
    getDdo(agency.id, id),
    listClientOptions(agency.id),
  ]);

  if (!data) notFound();
  const { ddo } = data;
  const heading = ddo.reference || ddo.title || "Untitled order";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href={`/ddo/${id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to {heading}
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Edit Duty Order</CardTitle>
          <CardDescription>Update this duty detail order.</CardDescription>
        </CardHeader>
        <CardContent>
          <DdoForm mode="edit" ddo={ddo} clientOptions={clientOptions} />
        </CardContent>
      </Card>
    </div>
  );
}
