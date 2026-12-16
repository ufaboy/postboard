import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { classifyPath, PAGE_PATTERN, pageCount, parsePage, parsePostId, POST_ID_PATTERN, routes } from "@/lib/routes";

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
    ["/feed", { kind: "internal" }],
    ["/feed/2", { kind: "internal" }],
    ["/feeds", { kind: "other" }],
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
    ["999", 999],
    ["1000", 1],
  ])("parses page %j as %j", (raw, expected) => {
    expect(parsePage(raw)).toBe(expected);
  });

  it.each([
    [0, 1],
    [12, 1],
    [13, 2],
    [100, 9],
  ])("splits %j posts into %j pages", (total, expected) => {
    expect(pageCount(total)).toBe(expected);
  });
});

describe("next.config routing", () => {
  const toRegExp = (source: string) =>
    new RegExp(`^${source.replace(/:id\(([^)]+)\)/, "($1)").replace(/\\\\/g, "\\")}$`);

  const phasedRewrites = async () => {
    const rewrites = await nextConfig.rewrites!();
    if (Array.isArray(rewrites)) throw new Error("expected phased rewrites");
    return { beforeFiles: rewrites.beforeFiles ?? [], afterFiles: rewrites.afterFiles ?? [] };
  };

  it("rewrites /?page=N onto the prerendered feed route before the home page matches", async () => {
    const { beforeFiles } = await phasedRewrites();
    expect(beforeFiles).toEqual([
      {
        source: "/",
        has: [{ type: "query", key: "page", value: `(?<page>${PAGE_PATTERN})` }],
        destination: "/feed/:page",
      },
    ]);
    const value = new RegExp(`^${beforeFiles[0].has![0].value}$`);
    expect(value.exec("12")?.groups?.page).toBe("12");
    expect(value.test("0")).toBe(false);
    expect(value.test("abc")).toBe(false);
    expect(value.test("1000")).toBe(false);
  });

  it("rewrites every public post shape onto internal routes, comments first", async () => {
    expect((await phasedRewrites()).afterFiles).toEqual([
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
    const [comments, post] = (await phasedRewrites()).afterFiles.slice(2).map((rewrite) => toRegExp(rewrite.source));
    expect(comments.test("/post-7-comments")).toBe(true);
    expect(post.test("/post-7-comments")).toBe(false);
    expect(post.test("/post-7")).toBe(true);
    expect(post.test("/post-abc")).toBe(false);
  });

  it("redirects internal URLs to their public form permanently", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toEqual([
      { source: `/feed/:page(${PAGE_PATTERN})`, destination: "/?page=:page", permanent: true },
      { source: `/posts/:id(${POST_ID_PATTERN})/comments`, destination: "/post-:id-comments", permanent: true },
      { source: `/posts/:id(${POST_ID_PATTERN})`, destination: "/post-:id", permanent: true },
    ]);
  });
});
