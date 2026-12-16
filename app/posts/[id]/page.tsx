import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MessageSquareIcon, UserRoundIcon } from "lucide-react";
import { PostSkeleton } from "@/components/article-skeleton";
import { CommentCount } from "@/components/comment-count";
import { JsonLd } from "@/components/json-ld";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getComments } from "@/lib/api";
import { findPost, postDescription, postStaticParams, requirePost } from "@/lib/post-page";
import { routes } from "@/lib/routes";
import { baseOpenGraph } from "@/lib/site";
import { blogPosting, postBreadcrumbs } from "@/lib/structured-data";
import { authorLabel, capitalize, toParagraphs } from "@/lib/text";

export const generateStaticParams = postStaticParams;

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  const post = await findPost(params);
  if (!post) return { title: "Post not found" };
  const title = capitalize(post.title);
  const description = postDescription(post);
  return {
    title,
    description,
    alternates: { canonical: routes.post(post.id) },
    openGraph: { ...baseOpenGraph, type: "article", title, description, url: routes.post(post.id) },
  };
}

export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <Suspense fallback={<PostSkeleton />}>
        <PostContent params={params} />
      </Suspense>
    </main>
  );
}

async function PostContent({ params }: Pick<PageProps<"/posts/[id]">, "params">) {
  const post = await requirePost(params);

  return (
    <>
      <JsonLd data={[blogPosting(post, postDescription(post)), postBreadcrumbs(post, "post")]} />
      <article className="flex flex-col gap-6">
        <header className="flex flex-col gap-4">
          <div className="flex items-center gap-3 text-sm text-muted-foreground" data-testid="post-meta">
            <Badge variant="secondary" className="font-mono">
              Post #{post.id}
            </Badge>
            <span className="inline-flex items-center gap-1.5">
              <UserRoundIcon className="size-4" />
              {authorLabel(post.userId)}
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{capitalize(post.title)}</h1>
        </header>
        <Separator />
        <div className="flex flex-col gap-4 text-lg leading-relaxed text-pretty" data-testid="post-body">
          {toParagraphs(post.body).map((paragraph, index) => (
            <p key={index}>{paragraph}.</p>
          ))}
        </div>
      </article>
      <Separator />
      <Link href={routes.comments(post.id)} className={buttonVariants({ size: "lg", className: "w-fit" })}>
        <MessageSquareIcon />
        <Suspense fallback="View comments">
          <CommentsLabel postId={post.id} />
        </Suspense>
      </Link>
    </>
  );
}

async function CommentsLabel({ postId }: { postId: number }) {
  const count = await getComments(postId)
    .then((comments) => comments.length)
    .catch(() => null);
  if (count === null) return "View comments";
  return (
    <>
      View <CommentCount postId={postId} serverCount={count} />
    </>
  );
}
