import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { classifyPath, parsePage, parsePostId, POST_ID_PATTERN, routes } from "@/lib/routes";

describe("routes", () => {
  it("builds public URLs", () => {
    expect(routes.home()).toBe("/");
    expect(routes.home(1)).toBe("/");
    expect(routes.home(3)).toBe("/?page=3");
    expect(routes.post(42)).toBe("/post-42");
    expect(routes.comments(42)).toBe("/post-42-comments");
    expect(routes.postImage(42)).toBe("/post-42/opengraph-image");
    expect(routes.commentsImage(42)).toBe("/post-42-comments/opengraph-image");
  });

  it.each([
    ["/post-7", { kind: "post", id: 7 }],
    ["/post-7-comments", { kind: "post", id: 7 }],
    ["/post-7/opengraph-image", { kind: "post", id: 7 }],
    ["/post-7-comments/opengraph-image", { kind: "post", id: 7 }],
    ["/posts", { kind: "internal" }],
    ["/posts/7", { kind: "internal" }],
    ["/posts/abc/comments", { kind: "internal" }],
    ["/posts/7/opengraph-image", { kind: "internal" }],
    ["/post-0", { kind: "other" }],
    ["/post-7/extra", { kind: "other" }],
    ["/postscript", { kind: "other" }],
    ["/", { kind: "other" }],
  ])("classifies %j for the proxy", (pathname, expected) => {
    expect(classifyPath(pathname)).toEqual(expected);
  });

  it.each([
    ["1", 1],
    ["100", 100],
    ["0", null],
    ["01", null],
    ["-1", null],
    ["1.5", null],
    ["abc", null],
    ["", null],
    ["1234567890", null],
  ])("parses post id %j as %j", (raw, expected) => {
    expect(parsePostId(raw)).toBe(expected);
  });

  it.each([
    [undefined, 1],
    ["2", 2],
    [["4", "5"], 4],
    ["0", 1],
    ["-3", 1],
    ["two", 1],
    ["99999", 1],
  ])("parses page %j as %j", (raw, expected) => {
    expect(parsePage(raw)).toBe(expected);
  });
});

describe("next.config routing", () => {
  const toRegExp = (source: string) =>
    new RegExp(`^${source.replace(/:id\(([^)]+)\)/, "($1)").replace(/\\\\/g, "\\")}$`);

  it("rewrites every public shape onto internal routes, comments first", async () => {
    const rewrites = await nextConfig.rewrites!();
    expect(rewrites).toEqual([
      {
        source: `/post-:id(${POST_ID_PATTERN})-comments/opengraph-image`,
        destination: "/posts/:id/comments/opengraph-image",
      },
      { source: `/post-:id(${POST_ID_PATTERN})/opengraph-image`, destination: "/posts/:id/opengraph-image" },
      { source: `/post-:id(${POST_ID_PATTERN})-comments`, destination: "/posts/:id/comments" },
      { source: `/post-:id(${POST_ID_PATTERN})`, destination: "/posts/:id" },
    ]);
  });

  it("keeps the post rewrite from swallowing the comments URL", async () => {
    const rewrites = (await nextConfig.rewrites!()) as { source: string }[];
    const [comments, post] = rewrites.slice(2).map((rewrite) => toRegExp(rewrite.source));
    expect(comments.test("/post-7-comments")).toBe(true);
    expect(post.test("/post-7-comments")).toBe(false);
    expect(post.test("/post-7")).toBe(true);
    expect(post.test("/post-abc")).toBe(false);
  });

  it("redirects internal URLs to their public form permanently", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toEqual([
      { source: `/posts/:id(${POST_ID_PATTERN})/comments`, destination: "/post-:id-comments", permanent: true },
      { source: `/posts/:id(${POST_ID_PATTERN})`, destination: "/post-:id", permanent: true },
    ]);
  });
});
