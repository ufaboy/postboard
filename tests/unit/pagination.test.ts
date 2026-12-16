import { describe, expect, it } from "vitest";
import { parseTotal, toPage } from "@/lib/pagination";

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
