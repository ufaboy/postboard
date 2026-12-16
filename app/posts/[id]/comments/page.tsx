import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, ViewTransition } from "react";
import { CommentsSkeleton } from "@/components/article-skeleton";
import { CommentsSection } from "@/components/comments-section";
import { JsonLd } from "@/components/json-ld";
import { getComments } from "@/lib/api";
import type { Comment, Post } from "@/lib/schemas";
import { findPost, postStaticParams, requirePost } from "@/lib/post-page";
import { routes } from "@/lib/routes";
import { baseOpenGraph, SITE_NAME, socialImages } from "@/lib/site";
import { postBreadcrumbs } from "@/lib/structured-data";
import { postTitleTransition } from "@/lib/transitions";
import { capitalize, countLabel, toSnippet } from "@/lib/text";

export const generateStaticParams = postStaticParams;

export async function generateMetadata({ params }: PageProps<"/posts/[id]/comments">): Promise<Metadata> {
  const post = await findPost(params);
  if (!post) return { title: "Post not found" };
  const comments = await getComments(post.id).catch((): Comment[] => []);
  const title = `Comments on ${capitalize(post.title)}`;
  const description = commentsDescription(post, comments);
  const images = socialImages(routes.commentsImage(post.id), `${SITE_NAME} discussion`);
  return {
    title,
    description,
    alternates: { canonical: routes.comments(post.id) },
    openGraph: { ...baseOpenGraph, ...images.openGraph, type: "article", title, description, url: routes.comments(post.id) },
    twitter: images.twitter,
  };
}

function commentsDescription(post: Post, comments: Comment[]): string {
  const [first] = comments;
  if (!first) return `Discussion of “${capitalize(post.title)}”.`;
  return toSnippet(`${countLabel(comments.length, "comment")} on post #${post.id}. ${capitalize(first.body)}`, 155);
}

export default function CommentsPage({ params }: PageProps<"/posts/[id]/comments">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 sm:pt-4">
      <p className="font-mono text-xs tracking-widest text-brand uppercase">Discussion</p>
      <Suspense fallback={<CommentsSkeleton />}>
        <CommentsContent params={params} />
      </Suspense>
    </main>
  );
}

async function CommentsContent({ params }: Pick<PageProps<"/posts/[id]/comments">, "params">) {
  const post = await requirePost(params);
  const comments = await getComments(post.id);

  return (
    <div className="flex flex-col gap-10">
      <JsonLd data={postBreadcrumbs(post, "comments")} />
      <ViewTransition name={postTitleTransition(post.id)}>
        <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight text-balance wrap-anywhere sm:text-4xl">
          <span className="sr-only">Comments on </span>
          <Link
            href={routes.post(post.id)}
            className="decoration-brand/60 decoration-1 underline-offset-[0.18em] hover:underline"
          >
            {capitalize(post.title)}
          </Link>
        </h1>
      </ViewTransition>
      <CommentsSection postId={post.id} initialComments={comments} />
    </div>
  );
}
