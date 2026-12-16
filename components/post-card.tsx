import Link from "next/link";
import { ArrowUpRightIcon, MessageSquareIcon, UserRoundIcon } from "lucide-react";
import { CommentCount } from "@/components/comment-count";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/lib/routes";
import type { PostPreview } from "@/lib/schemas";
import { authorLabel, capitalize } from "@/lib/text";

export function PostCard({ post }: { post: PostPreview }) {
  return (
    <Link
      href={routes.post(post.id)}
      className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      data-testid="post-card"
    >
      <Card className="h-full transition-[box-shadow,transform] duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono">#{String(post.id).padStart(3, "0")}</span>
            <ArrowUpRightIcon className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <CardTitle className="line-clamp-2 min-h-[2lh] text-base leading-snug wrap-anywhere">{capitalize(post.title)}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-4">
          <p className="line-clamp-3 wrap-anywhere text-muted-foreground">{capitalize(post.snippet)}</p>
          <div className="mt-auto flex items-center gap-4 text-xs text-muted-foreground" data-testid="post-meta">
            <span className="inline-flex items-center gap-1.5">
              <UserRoundIcon className="size-3.5" />
              {authorLabel(post.userId)}
            </span>
            {post.commentCount !== null && (
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareIcon className="size-3.5" />
                <CommentCount postId={post.id} serverCount={post.commentCount} />
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export function PostCardSkeleton() {
  return (
    <Card className="h-full">
      <CardHeader>
        <Skeleton className="h-3 w-10" />
        <Skeleton className="h-5 w-4/5" />
      </CardHeader>
      <CardContent className="space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="mt-4 h-3 w-1/2" />
      </CardContent>
    </Card>
  );
}

export function PostGrid({ children }: { children: React.ReactNode }) {
  return <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>;
}

export function PostGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <PostGrid>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <PostCardSkeleton />
        </li>
      ))}
    </PostGrid>
  );
}
