import Link from "next/link";
import type { Metadata } from "next";
import { Plus, MapPin } from "lucide-react";
import { requireAgency } from "@/lib/auth";
import { listPosts } from "@/lib/queries";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PostsTable } from "@/components/posts-table";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Posts" };

export default async function PostsPage() {
  const { agency } = await requireAgency();
  const posts = await listPosts(agency.id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Posts</h1>
          <p className="text-sm text-muted-foreground">
            {posts.length} post{posts.length === 1 ? "" : "s"} on record.
          </p>
        </div>
        <Link
          href="/posts/new"
          className={cn(buttonVariants({ size: "lg" }), "gap-2")}
        >
          <Plus className="size-4" aria-hidden />
          Add Post
        </Link>
      </header>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="rounded-lg bg-muted/40 px-4 py-12 text-center">
              <MapPin className="mx-auto size-8 text-muted-foreground" aria-hidden />
              <p className="mt-2 font-medium">No posts yet</p>
              <p className="text-sm text-muted-foreground">
                A post is a guard station — assign guards to posts in a duty
                detail order.
              </p>
              <Link
                href="/posts/new"
                className={cn(buttonVariants(), "mt-4 gap-2")}
              >
                <Plus className="size-4" aria-hidden />
                Add Post
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <PostsTable initialData={posts} />
      )}
    </div>
  );
}
