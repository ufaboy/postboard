import { connection } from "next/server";
import { Suspense } from "react";
import { PostListSkeleton } from "@/components/post-card";
import { PostFeed } from "@/components/post-feed";
import { fallbackTo } from "@/lib/failures";
import { loadFeed, type Feed } from "@/lib/feed-page";
import { POSTS_PER_PAGE } from "@/lib/routes";

export function FeedPage({ page }: { page: number }) {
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
      <PrerenderedFeed page={page} />
    </main>
  );
}

async function PrerenderedFeed({ page }: { page: number }) {
  const feed = await loadFeed(page).catch(fallbackTo(`prerendered feed page ${page}`, null));
  if (feed) return <FeedList feed={feed} />;
  return (
    <Suspense fallback={<PostListSkeleton count={POSTS_PER_PAGE} />}>
      <RequestTimeFeed page={page} />
    </Suspense>
  );
}

async function RequestTimeFeed({ page }: { page: number }) {
  await connection();
  return <FeedList feed={await loadFeed(page)} />;
}

function FeedList({ feed }: { feed: Feed }) {
  return <PostFeed initialPosts={feed.posts} initialPage={feed.page} total={feed.total} initialHasMore={feed.hasMore} />;
}
