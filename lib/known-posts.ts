import { fallbackTo } from "./failures";
import { fetchPostIds } from "./jsonplaceholder";

const FRESH_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 1000;

type Snapshot = { ids: Promise<ReadonlySet<number> | null>; expiresAt: number };

export type PostIdIndex = {
  mayExist: (id: number) => Promise<boolean>;
  count: () => Promise<number | null>;
};

export function createPostIdIndex(load: () => Promise<number[]>, now: () => number = Date.now): PostIdIndex {
  let snapshot: Snapshot | null = null;

  function refresh(): Snapshot {
    const next: Snapshot = {
      ids: load()
        .then((ids) => (ids.length > 0 ? new Set(ids) : null))
        .catch(fallbackTo("post id index", null)),
      expiresAt: now() + RETRY_MS,
    };
    void next.ids.then((ids) => {
      if (ids) next.expiresAt = now() + FRESH_MS;
    });
    return next;
  }

  function current(): Promise<ReadonlySet<number> | null> {
    if (!snapshot || now() >= snapshot.expiresAt) snapshot = refresh();
    return snapshot.ids;
  }

  return {
    mayExist: async (id) => {
      const ids = await current();
      return ids === null || ids.has(id);
    },
    count: async () => (await current())?.size ?? null,
  };
}

export const knownPosts = createPostIdIndex(fetchPostIds);
