import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GuardForm } from "@/components/guard-form";

export const metadata: Metadata = { title: "Add Guard" };

export default function NewGuardPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/guards"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to guards
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Add a Guard</CardTitle>
          <CardDescription>
            Create the guard record first; you can add licenses and
            certifications on the next screen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GuardForm />
        </CardContent>
      </Card>
    </div>
  );
}
