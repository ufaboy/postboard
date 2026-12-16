import { describe, expect, it, vi } from "vitest";
import { createPostIdIndex } from "@/lib/known-posts";

const DAY = 24 * 60 * 60 * 1000;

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

  it("reloads the list once a day", async () => {
    const time = clock();
    const load = vi.fn().mockResolvedValueOnce([1]).mockResolvedValueOnce([1, 2]);
    const { mayExist } = createPostIdIndex(load, time.now);
    expect(await mayExist(2)).toBe(false);
    time.advance(DAY - 1);
    expect(await mayExist(2)).toBe(false);
    time.advance(1);
    expect(await mayExist(2)).toBe(true);
  });
});
