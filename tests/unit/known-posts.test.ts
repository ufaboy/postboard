import { describe, expect, it, vi } from "vitest";
import { createPostIdIndex } from "@/lib/known-posts";

const HOUR = 60 * 60 * 1000;

function clock(start = 0) {
  let time = start;
  return { now: () => time, advance: (ms: number) => (time += ms) };
}

describe("post id index", () => {
  it("answers from one shared load", async () => {
    const load = vi.fn(async () => [1, 2, 3]);
    const { mayExist } = createPostIdIndex(load);
    expect(await Promise.all([mayExist(1), mayExist(3), mayExist(4)])).toEqual([true, true, false]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("lets every id through while the list is unavailable, then retries", async () => {
    const time = clock();
    const load = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([1]);
    const { mayExist } = createPostIdIndex(load, time.now);
    expect(await mayExist(999)).toBe(true);
    time.advance(60_000);
    expect(await mayExist(999)).toBe(false);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("treats an empty list as unavailable", async () => {
    const { mayExist } = createPostIdIndex(async () => []);
    expect(await mayExist(1)).toBe(true);
  });

  it("counts the known posts, or answers null while the list is unavailable", async () => {
    expect(await createPostIdIndex(async () => [1, 2, 3]).count()).toBe(3);
    expect(await createPostIdIndex(async () => []).count()).toBeNull();
  });

  it("refreshes once for a new post and page after the retry interval", async () => {
    const time = clock();
    const load = vi.fn().mockResolvedValueOnce([1]).mockResolvedValueOnce([1, 2]);
    const index = createPostIdIndex(load, time.now);
    expect(await index.count()).toBe(1);
    time.advance(59_999);
    expect(await index.mayExist(2)).toBe(false);
    time.advance(1);
    expect(await Promise.all([index.count(2), index.mayExist(2)])).toEqual([2, true]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("reloads the list once an hour for known posts", async () => {
    const time = clock();
    const load = vi.fn().mockResolvedValueOnce([1]).mockResolvedValueOnce([1, 2]);
    const { mayExist } = createPostIdIndex(load, time.now);
    expect(await mayExist(2)).toBe(false);
    time.advance(HOUR - 1);
    expect(await mayExist(1)).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
    time.advance(1);
    expect(await mayExist(2)).toBe(true);
  });
});
