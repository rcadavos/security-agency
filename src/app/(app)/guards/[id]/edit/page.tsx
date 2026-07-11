import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getGuardWithCredentials } from "@/lib/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GuardForm } from "@/components/guard-form";

export const metadata: Metadata = { title: "Edit Guard" };

export default async function EditGuardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const data = await getGuardWithCredentials(agency.id, id);

  if (!data) notFound();
  const { guard } = data;
  const fullName = `${guard.firstName} ${guard.lastName}`;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href={`/guards/${id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to {fullName}
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Edit Guard</CardTitle>
          <CardDescription>Update {fullName}&apos;s details.</CardDescription>
        </CardHeader>
        <CardContent>
          <GuardForm mode="edit" guard={guard} />
        </CardContent>
      </Card>
    </div>
  );
}
