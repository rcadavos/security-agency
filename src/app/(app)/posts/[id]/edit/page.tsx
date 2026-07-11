import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { getPost, listClientOptions } from "@/lib/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PostForm } from "@/components/post-form";

export const metadata: Metadata = { title: "Edit Post" };

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { agency } = await requireAgency();
  const [post, clientOptions] = await Promise.all([
    getPost(agency.id, id),
    listClientOptions(agency.id),
  ]);

  if (!post) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href={`/posts/${id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to {post.name}
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Edit Post</CardTitle>
          <CardDescription>Update {post.name}&apos;s details.</CardDescription>
        </CardHeader>
        <CardContent>
          <PostForm mode="edit" post={post} clientOptions={clientOptions} />
        </CardContent>
      </Card>
    </div>
  );
}
