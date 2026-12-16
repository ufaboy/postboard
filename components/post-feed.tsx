"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { loadPostsPage } from "@/app/actions";
import { PostCard, PostCardSkeleton, PostGrid } from "@/components/post-card";
import { buttonVariants } from "@/components/ui/button";
import { POSTS_PER_PAGE, routes } from "@/lib/routes";
import type { PostPreview } from "@/lib/schemas";

type PostFeedProps = {
  initialPosts: PostPreview[];
  initialPage: number;
  total: number;
};

export function PostFeed({ initialPosts, initialPage, total }: PostFeedProps) {
  const [source, setSource] = useState(initialPosts);
  const [posts, setPosts] = useState(initialPosts);
  const [page, setPage] = useState(initialPage);
  const [isPending, startTransition] = useTransition();

  if (source !== initialPosts) {
    setSource(initialPosts);
    setPosts(initialPosts);
    setPage(initialPage);
  }

  const hasMore = posts.length < total;
  const nextPage = page + 1;
  const skeletonCount = Math.min(POSTS_PER_PAGE, total - posts.length);

  function showMore(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (isPending) return;

    startTransition(async () => {
      try {
        const next = await loadPostsPage(nextPage);
        startTransition(() => {
          setPosts((current) => {
            const known = new Set(current.map((post) => post.id));
            return [...current, ...next.posts.filter((post) => !known.has(post.id))];
          });
          setPage(nextPage);
        });
        window.history.replaceState(window.history.state, "", routes.home(nextPage));
      } catch {
        toast.error("Could not load more posts. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <PostGrid>
        {posts.map((post, index) => (
          <li
            key={post.id}
            className="animate-in duration-500 fade-in slide-in-from-bottom-2 fill-mode-both"
            style={{ animationDelay: `${(index % POSTS_PER_PAGE) * 30}ms` }}
          >
            <PostCard post={post} />
          </li>
        ))}
        {isPending &&
          Array.from({ length: skeletonCount }, (_, index) => (
            <li key={`skeleton-${index}`} aria-hidden>
              <PostCardSkeleton />
            </li>
          ))}
      </PostGrid>

      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite" data-testid="feed-status">
          Showing {posts.length} of {total} posts
        </p>
        {hasMore ? (
          <Link
            href={routes.home(nextPage)}
            scroll={false}
            onClick={showMore}
            aria-busy={isPending}
            className={buttonVariants({ variant: "outline", size: "lg", className: "min-w-40" })}
          >
            {isPending && <Loader2Icon className="animate-spin" />}
            {isPending ? "Loading…" : "Show More"}
          </Link>
        ) : (
          <p className="text-sm font-medium">You have reached the end.</p>
        )}
      </div>
    </div>
  );
}
