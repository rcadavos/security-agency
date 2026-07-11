import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft, Pencil } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getPost } from "@/lib/queries";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { deletePost } from "@/app/(app)/posts/actions";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatPeso } from "@/lib/utils";

export const metadata: Metadata = { title: "Post" };

function InfoItem({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm whitespace-pre-line">{value || "—"}</dd>
    </div>
  );
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const post = await getPost(agency.id, id);

  if (!post) notFound();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <Link
        href="/posts"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to posts
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="text-2xl">{post.name}</CardTitle>
            {post.clientId && post.clientName ? (
              <Link href={`/clients/${post.clientId}`}>
                <Badge variant="secondary">{post.clientName}</Badge>
              </Link>
            ) : (
              <Badge variant="secondary">Internal</Badge>
            )}
            <div className="ml-auto flex items-center gap-2">
              <Link
                href={`/posts/${post.id}/edit`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "gap-2",
                )}
              >
                <Pencil className="size-4" aria-hidden />
                Edit
              </Link>
              <ConfirmDeleteButton
                action={deletePost.bind(null, post.id)}
                title={`Delete ${post.name}?`}
                description="Posts referenced by a duty detail order cannot be deleted."
                successMessage="Post deleted"
                redirectTo="/posts"
                invalidateKeys={[queryKeys.posts, queryKeys.clients]}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <InfoItem label="Client" value={post.clientName ?? "Internal"} />
            <InfoItem
              label="Rate / Guard-Day"
              value={post.ratePerGuardDay != null ? formatPeso(post.ratePerGuardDay) : null}
            />
            <div className="col-span-2 sm:col-span-3">
              <dt className="text-xs text-muted-foreground">Location</dt>
              <dd className="text-sm whitespace-pre-line">{post.location || "—"}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
