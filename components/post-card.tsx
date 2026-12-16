import Link from "next/link";
import { ViewTransition } from "react";
import { cn } from "cn";
import { CommentCount } from "@/components/comment-count";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/lib/routes";
import { postTitleTransition } from "@/lib/transitions";
import type { PostPreview } from "@/lib/schemas";
import { authorLabel, capitalize, postNumber } from "@/lib/text";

type PostCardProps = {
  post: PostPreview;
  lead?: boolean;
};

export function PostCard({ post, lead = false }: PostCardProps) {
  return (
    <Link
      href={routes.post(post.id)}
      className={cn(
        "group grid gap-x-6 gap-y-3 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        lead ? "py-8 sm:py-10" : "py-6 sm:grid-cols-[4.5rem_1fr]",
      )}
      data-testid="post-card"
    >
      <span className={cn("font-mono text-sm text-brand", lead ? "tracking-widest uppercase" : "pt-1.5")}>
        {lead ? `Lead story · ${postNumber(post.id)}` : postNumber(post.id)}
      </span>
      <div className="flex min-w-0 flex-col gap-3">
        <ViewTransition name={postTitleTransition(post.id)}>
          <h2
            className={cn(
              "w-fit font-serif font-semibold tracking-tight text-balance wrap-anywhere decoration-brand/60 decoration-1 underline-offset-[0.18em] group-hover:underline",
              lead ? "max-w-3xl text-3xl leading-tight sm:text-5xl sm:leading-[1.08]" : "line-clamp-2 text-xl leading-snug sm:text-2xl",
            )}
          >
            {capitalize(post.title)}
          </h2>
        </ViewTransition>
        <p
          className={cn(
            "max-w-2xl font-serif wrap-anywhere text-muted-foreground text-pretty",
            lead ? "line-clamp-3 text-lg leading-relaxed sm:text-xl" : "line-clamp-2 leading-relaxed",
          )}
        >
          {capitalize(post.snippet)}
        </p>
        <PostMeta post={post} />
      </div>
    </Link>
  );
}

function PostMeta({ post }: { post: PostPreview }) {
  return (
    <div className="flex items-center gap-3 text-xs tracking-wide text-muted-foreground uppercase" data-testid="post-meta">
      <span>{authorLabel(post.userId)}</span>
      {post.commentCount !== null && (
        <span className="flex items-center gap-3 before:size-1 before:rounded-full before:bg-border before:content-['']">
          <CommentCount postId={post.id} serverCount={post.commentCount} />
        </span>
      )}
    </div>
  );
}

export function PostCardSkeleton({ lead = false }: { lead?: boolean }) {
  return (
    <div className={cn("grid gap-x-6 gap-y-3", lead ? "py-8 sm:py-10" : "py-6 sm:grid-cols-[4.5rem_1fr]")}>
      <Skeleton className={cn("h-4", lead ? "w-40" : "mt-1.5 w-10")} />
      <div className="flex flex-col gap-3">
        <Skeleton className={lead ? "h-12 w-4/5" : "h-7 w-3/4"} />
        {lead && <Skeleton className="h-12 w-3/5" />}
        <Skeleton className="h-4 w-full max-w-2xl" />
        <Skeleton className="h-4 w-2/3 max-w-xl" />
        <Skeleton className="mt-1 h-3 w-36" />
      </div>
    </div>
  );
}

export function PostList({ children }: { children: React.ReactNode }) {
  return <ul className="flex flex-col divide-y border-y">{children}</ul>;
}

export function PostListSkeleton({ count = 12 }: { count?: number }) {
  return (
    <PostList>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <PostCardSkeleton lead={index === 0} />
        </li>
      ))}
    </PostList>
  );
}
