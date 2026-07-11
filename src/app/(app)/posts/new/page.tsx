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
import { PostForm } from "@/components/post-form";

export const metadata: Metadata = { title: "Add Post" };

export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const { clientId } = await searchParams;
  const { agency } = await requireAgency();
  const clientOptions = await listClientOptions(agency.id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/posts"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to posts
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Add a Post</CardTitle>
          <CardDescription>
            A post is a guard station. Link it to a client for billing, or leave
            it internal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PostForm clientOptions={clientOptions} defaultClientId={clientId} />
        </CardContent>
      </Card>
    </div>
  );
}
