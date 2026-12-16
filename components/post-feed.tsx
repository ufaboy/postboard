"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { loadPostsPage } from "@/app/actions";
import { PostCard, PostCardSkeleton, PostList } from "@/components/post-card";
import { buttonVariants } from "@/components/ui/button";
import { markInteractive } from "@/lib/mark-interactive";
import { POSTS_PER_PAGE, routes } from "@/lib/routes";
import type { PostPreview } from "@/lib/schemas";

type PostFeedProps = {
  initialPosts: PostPreview[];
  initialPage: number;
  total: number | null;
  initialHasMore: boolean;
};

export function PostFeed({ initialPosts, initialPage, total, initialHasMore }: PostFeedProps) {
  const [source, setSource] = useState(initialPosts);
  const [posts, setPosts] = useState(initialPosts);
  const [page, setPage] = useState(initialPage);
  const [revealId, setRevealId] = useState<number | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [hasMore, setHasMore] = useState(initialHasMore);

  if (source !== initialPosts) {
    setSource(initialPosts);
    setPosts(initialPosts);
    setPage(initialPage);
    setRevealId(null);
    setHasMore(initialHasMore);
  }

  const nextPage = page + 1;
  const skeletonCount = total === null ? POSTS_PER_PAGE : Math.min(POSTS_PER_PAGE, total - posts.length);

  async function showMore(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (isPending) return;

    setIsPending(true);
    try {
      const next = await loadPostsPage(nextPage);
      setPosts((current) => {
        const known = new Set(current.map((post) => post.id));
        return [...current, ...next.posts.filter((post) => !known.has(post.id))];
      });
      setPage(nextPage);
      setHasMore(next.hasMore);
      setRevealId(next.posts.find((post) => !posts.some(({ id }) => id === post.id))?.id ?? null);
    } catch {
      toast.error("Could not load more posts. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PostList>
        {posts.map((post, index) => (
          <li
            key={post.id}
            ref={post.id === revealId ? revealPost : undefined}
            className="scroll-mt-20 animate-in duration-500 fade-in slide-in-from-bottom-2 fill-mode-both"
            style={{ animationDelay: `${(index % POSTS_PER_PAGE) * 30}ms` }}
          >
            <PostCard post={post} lead={index === 0} />
          </li>
        ))}
        {isPending &&
          Array.from({ length: skeletonCount }, (_, index) => (
            <li key={`skeleton-${index}`} aria-hidden>
              <PostCardSkeleton />
            </li>
          ))}
      </PostList>

      <div className="flex flex-col items-center gap-3">
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase" aria-live="polite" data-testid="feed-status">
          {total === null ? `Showing ${posts.length} posts` : `Showing ${posts.length} of ${total} posts`}
        </p>
        {hasMore ? (
          <Link
            ref={markInteractive}
            href={routes.home(nextPage)}
            scroll={false}
            onClick={showMore}
            aria-busy={isPending}
            className={buttonVariants({ variant: "outline", size: "lg", className: "min-w-44 rounded-full bg-transparent" })}
          >
            {isPending && <Loader2Icon className="animate-spin" />}
            {isPending ? "Loading…" : "Show More"}
          </Link>
        ) : (
          <p className="font-serif text-lg italic">You have reached the end.</p>
        )}
      </div>
    </div>
  );
}

function revealPost(node: HTMLLIElement | null) {
  if (!node) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  node.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  node.querySelector("a")?.focus({ preventScroll: true });
}
