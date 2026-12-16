import { describe, expect, it, vi } from "vitest";
import { collectPages, parseTotal, toPage } from "@/lib/pagination";

const range = (from: number, count: number) => Array.from({ length: count }, (_, index) => from + index);

describe("pagination", () => {
  it.each([
    ["100", 100],
    ["0", 0],
    [null, null],
    ["", null],
    ["abc", null],
    ["-1", null],
  ])("parses X-Total-Count %j as %j", (header, expected) => {
    expect(parseTotal(header)).toBe(expected);
  });

  it("trusts a known total", () => {
    expect(toPage(range(1, 13), 0, 12, "100")).toEqual({ items: range(1, 12), total: 100, hasMore: true });
    expect(toPage(range(97, 4), 96, 12, "100")).toEqual({ items: range(97, 4), total: 100, hasMore: false });
  });

  it("uses the extra record when the total is unknown", () => {
    expect(toPage(range(1, 13), 0, 12, null)).toEqual({ items: range(1, 12), total: null, hasMore: true });
    expect(toPage(range(1, 12), 0, 12, null)).toEqual({ items: range(1, 12), total: null, hasMore: false });
  });
});

describe("collectPages", () => {
  function source(lastPage: number | null) {
    const calls: number[] = [];
    let inFlight = 0;
    let peak = 0;
    const load = async (page: number) => {
      calls.push(page);
      peak = Math.max(peak, ++inFlight);
      await Promise.resolve();
      inFlight--;
      return { page, hasMore: lastPage === null || page < lastPage };
    };
    return { calls, load, peak: () => peak };
  }

  it("stops at the last page even when far more pages are asked for", async () => {
    const api = source(9);
    const pages = await collectPages(999, api.load, 3);
    expect(pages.map(({ page }) => page)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(api.calls).toHaveLength(9);
    expect(api.peak()).toBe(3);
  });

  it("asks for at most one batch past the end", async () => {
    const api = source(4);
    expect((await collectPages(999, api.load, 3)).map(({ page }) => page)).toEqual([1, 2, 3, 4]);
    expect(api.calls).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("never asks for more than the page limit", async () => {
    const api = source(null);
    expect(await collectPages(20, api.load, 3)).toHaveLength(20);
    expect(Math.max(...api.calls)).toBe(20);
  });

  it("stops at the first failing batch when the API is down", async () => {
    const load = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(collectPages(999, load, 3)).rejects.toThrow("offline");
    expect(load).toHaveBeenCalledTimes(3);
  });
});
