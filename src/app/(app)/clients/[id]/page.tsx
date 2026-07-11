import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft, Pencil, Plus, MapPin } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getClient } from "@/lib/queries";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { deleteClient } from "@/app/(app)/clients/actions";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatPeso } from "@/lib/utils";

export const metadata: Metadata = { title: "Client" };

function InfoItem({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value || "—"}</dd>
    </div>
  );
}

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const data = await getClient(agency.id, id);

  if (!data) notFound();
  const { client, posts } = data;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <Link
        href="/clients"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to clients
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="text-2xl">{client.name}</CardTitle>
            <div className="ml-auto flex items-center gap-2">
              <Link
                href={`/clients/${client.id}/edit`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "gap-2",
                )}
              >
                <Pencil className="size-4" aria-hidden />
                Edit
              </Link>
              <ConfirmDeleteButton
                action={deleteClient.bind(null, client.id)}
                title={`Delete ${client.name}?`}
                description="Posts linked to this client will be unlinked, not deleted."
                successMessage="Client deleted"
                redirectTo="/clients"
                invalidateKeys={[queryKeys.clients, queryKeys.posts]}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <InfoItem label="Contact Person" value={client.contactName} />
            <InfoItem label="Contact Phone" value={client.contactPhone} />
            <InfoItem label="Contact Email" value={client.contactEmail} />
            <InfoItem
              label="Rate / Guard-Day"
              value={client.ratePerGuardDay != null ? formatPeso(client.ratePerGuardDay) : null}
            />
            <div className="col-span-2 sm:col-span-3 lg:col-span-4">
              <dt className="text-xs text-muted-foreground">Address</dt>
              <dd className="text-sm whitespace-pre-line">{client.address || "—"}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Posts</CardTitle>
          <CardDescription>Guard posts deployed for this client.</CardDescription>
          <CardAction>
            <Link
              href={`/posts/new?clientId=${client.id}`}
              className={cn(buttonVariants({ size: "sm" }), "gap-2")}
            >
              <Plus className="size-4" aria-hidden />
              Add Post
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          {posts.length === 0 ? (
            <div className="rounded-lg bg-muted/40 px-4 py-10 text-center">
              <MapPin className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-2 font-medium">No posts yet</p>
              <p className="text-sm text-muted-foreground">
                Add a post to deploy guards for this client.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <caption className="sr-only">Posts for {client.name}</caption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Post</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Rate / Guard-Day</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {posts.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <Link
                          href={`/posts/${p.id}`}
                          className="font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                        >
                          {p.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.location ?? "—"}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums">
                        {formatPeso(p.ratePerGuardDay)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
