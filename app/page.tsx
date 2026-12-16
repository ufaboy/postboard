import type { Metadata } from "next";
import { Suspense } from "react";
import { PostListSkeleton } from "@/components/post-card";
import { PostFeed } from "@/components/post-feed";
import { getPostPreviews } from "@/lib/api";
import { parsePage, POSTS_PER_PAGE, routes } from "@/lib/routes";
import { baseOpenGraph, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: routes.home() },
  openGraph: { ...baseOpenGraph, type: "website", title: SITE_NAME, description: SITE_DESCRIPTION, url: routes.home() },
};

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main className="flex flex-col gap-10">
      <section className="flex max-w-2xl flex-col gap-4">
        <p className="font-mono text-xs tracking-widest text-brand uppercase">The latest from the board</p>
        <h1 className="font-serif text-5xl font-semibold tracking-tight text-balance sm:text-6xl">
          Posts worth a <em className="font-normal">slow</em> read
        </h1>
        <p className="font-serif text-xl leading-relaxed text-muted-foreground text-pretty">
          A hundred stories from JSONPlaceholder, served twelve at a time. Open one to read it in full and join the
          conversation.
        </p>
      </section>
      <Suspense fallback={<PostListSkeleton count={POSTS_PER_PAGE} />}>
        <Feed searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Feed({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const page = parsePage((await searchParams).page);
  const { posts, total } = await getPostPreviews(0, page * POSTS_PER_PAGE);
  const visiblePage = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));

  return <PostFeed initialPosts={posts} initialPage={visiblePage} total={total} />;
}
