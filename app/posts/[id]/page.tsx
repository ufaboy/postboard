import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, ViewTransition } from "react";
import { ArrowRightIcon } from "lucide-react";
import { PostSkeleton } from "@/components/article-skeleton";
import { CommentCount } from "@/components/comment-count";
import { JsonLd } from "@/components/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { getComments } from "@/lib/api";
import { findPost, postDescription, postStaticParams, requirePost } from "@/lib/post-page";
import { routes } from "@/lib/routes";
import { baseOpenGraph, SITE_NAME, socialImages } from "@/lib/site";
import { blogPosting, postBreadcrumbs } from "@/lib/structured-data";
import { postTitleTransition } from "@/lib/transitions";
import { authorLabel, capitalize, postNumber, toParagraphs } from "@/lib/text";

export const generateStaticParams = postStaticParams;

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  const post = await findPost(params);
  if (!post) return { title: "Post not found" };
  const title = capitalize(post.title);
  const description = postDescription(post);
  const images = socialImages(routes.postImage(post.id), `${SITE_NAME} post`);
  return {
    title,
    description,
    alternates: { canonical: routes.post(post.id) },
    openGraph: { ...baseOpenGraph, ...images.openGraph, type: "article", title, description, url: routes.post(post.id) },
    twitter: images.twitter,
  };
}

export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 sm:pt-4">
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
      <article className="flex flex-col gap-8">
        <header className="flex flex-col gap-5">
          <p className="flex items-center gap-3 text-xs tracking-widest text-muted-foreground uppercase" data-testid="post-meta">
            <span className="font-mono text-brand">{postNumber(post.id)}</span>
            <span className="h-px w-6 bg-border" />
            <span>{authorLabel(post.userId)}</span>
          </p>
          <ViewTransition name={postTitleTransition(post.id)}>
            <h1 className="font-serif text-4xl leading-[1.1] font-semibold tracking-tight text-balance wrap-anywhere sm:text-5xl">
              {capitalize(post.title)}
            </h1>
          </ViewTransition>
        </header>
        <div className="rule-double" />
        <div className="flex flex-col gap-5 font-serif text-xl leading-relaxed text-pretty" data-testid="post-body">
          {toParagraphs(post.body).map((paragraph, index) => (
            <p key={index} className={index === 0 ? "drop-cap" : undefined}>
              {paragraph}.
            </p>
          ))}
        </div>
      </article>
      <div aria-hidden className="flex justify-center gap-3">
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="size-1.5 rotate-45 bg-brand" />
        ))}
      </div>
      <Link
        href={routes.comments(post.id)}
        className={buttonVariants({ size: "lg", className: "group w-fit self-center rounded-full px-5" })}
      >
        <Suspense fallback="View comments">
          <CommentsLabel postId={post.id} />
        </Suspense>
        <ArrowRightIcon className="transition-transform group-hover:translate-x-0.5" />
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
