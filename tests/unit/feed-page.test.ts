import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PostPreviewPage } from "@/lib/schemas";

vi.mock("server-only", () => ({}));

const getPostPreviewPage = vi.fn<(page: number) => Promise<PostPreviewPage>>();
vi.mock("@/lib/api", () => ({ getPostIds: vi.fn(), getPostPreviewPage }));

const { loadFeed, MAX_FEED_PAGES } = await import("@/lib/feed-page");

function previews(page: number, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: (page - 1) * 12 + index + 1,
    userId: 1,
    title: "title",
    snippet: "snippet",
    commentCount: 0,
  }));
}

beforeEach(() => {
  getPostPreviewPage.mockReset();
});

describe("loadFeed with the post index unavailable", () => {
  it("loads only the pages that exist when the proxy lets ?page=999 through", async () => {
    getPostPreviewPage.mockImplementation(async (page) => ({
      posts: previews(page, page < 9 ? 12 : 4),
      total: null,
      hasMore: page < 9,
    }));
    const feed = await loadFeed(999);
    expect(feed.posts).toHaveLength(100);
    expect(feed).toMatchObject({ page: 9, hasMore: false });
    expect(getPostPreviewPage.mock.calls.length).toBeLessThanOrEqual(11);
  });

  it("caps the pages it loads when the source never ends", async () => {
    getPostPreviewPage.mockImplementation(async (page) => ({ posts: previews(page, 12), total: null, hasMore: true }));
    const feed = await loadFeed(999);
    expect(getPostPreviewPage).toHaveBeenCalledTimes(MAX_FEED_PAGES);
    expect(feed).toMatchObject({ page: MAX_FEED_PAGES, hasMore: true });
  });

  it("gives up after one batch when the API is down", async () => {
    getPostPreviewPage.mockImplementation(async () => {
      throw new Error("offline");
    });
    await expect(loadFeed(999)).rejects.toThrow("offline");
    expect(getPostPreviewPage.mock.calls.length).toBeLessThanOrEqual(3);
  });
});
