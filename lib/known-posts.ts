import { fallbackTo } from "./failures";
import { fetchPostIds } from "./jsonplaceholder";

const FRESH_MS = 60 * 60 * 1000;
const RETRY_MS = 60 * 1000;

type Snapshot = { ids: Promise<ReadonlySet<number> | null>; expiresAt: number; retryAt: number };

export type PostIdIndex = {
  mayExist: (id: number) => Promise<boolean>;
  count: (minPosts?: number) => Promise<number | null>;
};

export function createPostIdIndex(load: () => Promise<number[]>, now: () => number = Date.now): PostIdIndex {
  let snapshot: Snapshot | null = null;

  function refresh(): Snapshot {
    const next: Snapshot = {
      ids: load()
        .then((ids) => (ids.length > 0 ? new Set(ids) : null))
        .catch(fallbackTo("post id index", null)),
      expiresAt: now() + RETRY_MS,
      retryAt: now() + RETRY_MS,
    };
    void next.ids.then((ids) => {
      if (ids) {
        next.expiresAt = now() + FRESH_MS;
        next.retryAt = now() + RETRY_MS;
      }
    });
    return next;
  }

  async function current(missing?: (ids: ReadonlySet<number>) => boolean): Promise<ReadonlySet<number> | null> {
    if (!snapshot || now() >= snapshot.expiresAt) snapshot = refresh();
    const previous = snapshot;
    const ids = await previous.ids;
    if (ids && missing?.(ids) && now() >= previous.retryAt) {
      if (snapshot === previous) snapshot = refresh();
      return snapshot.ids;
    }
    return ids;
  }

  return {
    mayExist: async (id) => {
      const ids = await current((known) => !known.has(id));
      return ids === null || ids.has(id);
    },
    count: async (minPosts = 0) => (await current((known) => known.size < minPosts))?.size ?? null,
  };
}

export const knownPosts = createPostIdIndex(fetchPostIds);
