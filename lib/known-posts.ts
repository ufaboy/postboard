import { fetchPostIds } from "./jsonplaceholder";

const FRESH_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 1000;

type Snapshot = { ids: Promise<ReadonlySet<number> | null>; expiresAt: number };

export function createPostIdIndex(load: () => Promise<number[]>, now: () => number = Date.now) {
  let snapshot: Snapshot | null = null;

  function refresh(): Snapshot {
    const next: Snapshot = {
      ids: load()
        .then((ids) => (ids.length > 0 ? new Set(ids) : null))
        .catch(() => null),
      expiresAt: now() + RETRY_MS,
    };
    void next.ids.then((ids) => {
      if (ids) next.expiresAt = now() + FRESH_MS;
    });
    return next;
  }

  return async function mayExist(id: number): Promise<boolean> {
    if (!snapshot || now() >= snapshot.expiresAt) snapshot = refresh();
    const ids = await snapshot.ids;
    return ids === null || ids.has(id);
  };
}

export const postMayExist = createPostIdIndex(fetchPostIds);
