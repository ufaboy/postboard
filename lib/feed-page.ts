import "server-only";

import type { Metadata } from "next";
import { getPostIds, getPostPreviewPage } from "./api";
import { pageCount, parsePage, POSTS_PER_PAGE, routes } from "./routes";
import { fallbackTo } from "./failures";
import { collectPages } from "./pagination";
import type { PostPreviewPage } from "./schemas";
import { baseOpenGraph, SITE_DESCRIPTION, SITE_NAME } from "./site";

export type Feed = PostPreviewPage & { page: number };

export const MAX_FEED_PAGES = 20;
const FEED_BATCH_SIZE = 3;

export const feedMetadata: Metadata = {
  alternates: { canonical: routes.home() },
  openGraph: { ...baseOpenGraph, type: "website", title: SITE_NAME, description: SITE_DESCRIPTION, url: routes.home() },
};

export async function feedStaticParams(): Promise<{ page: string }[]> {
  const ids = await getPostIds().catch(fallbackTo("feed static params", [] as number[]));
  return Array.from({ length: pageCount(ids.length) }, (_, index) => ({ page: String(index + 1) }));
}

export async function feedPageFromParams(params: Promise<{ page: string }>): Promise<number> {
  return parsePage((await params).page);
}

export async function loadFeed(page: number): Promise<Feed> {
  const pages = await collectPages(Math.min(page, MAX_FEED_PAGES), getPostPreviewPage, FEED_BATCH_SIZE);
  const posts = pages.flatMap((loaded) => loaded.posts);
  return {
    posts,
    total: pages[0].total,
    hasMore: pages[pages.length - 1].hasMore,
    page: Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE)),
  };
}
