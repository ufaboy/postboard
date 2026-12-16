import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { absoluteUrl } from "@/lib/site";
import { blogPosting, postBreadcrumbs, serializeJsonLd } from "@/lib/structured-data";

const post = { userId: 3, id: 7, title: "a short title", body: "first line\nsecond line" };

describe("structured data", () => {
  it("describes a post as a BlogPosting with absolute URLs", () => {
    const data = blogPosting(post, "A short description");
    expect(data).toMatchObject({
      "@type": "BlogPosting",
      url: absoluteUrl("/post-7"),
      headline: "A short title",
      author: { "@type": "Person", name: "User 3" },
      discussionUrl: absoluteUrl("/post-7-comments"),
    });
  });

  it("lists breadcrumbs down to the comments page", () => {
    const items = postBreadcrumbs(post, "comments").itemListElement;
    expect(items).toEqual([
      { "@type": "ListItem", position: 1, name: "Postboard", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "A short title", item: absoluteUrl("/post-7") },
      { "@type": "ListItem", position: 3, name: "Comments", item: absoluteUrl("/post-7-comments") },
    ]);
  });

  it("cannot close the script tag from inside the data", () => {
    const serialized = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("robots.txt", () => {
  it("lets crawlers reach internal URLs so they see the 308 redirects", () => {
    const result = robots();
    expect(result.rules).toEqual({ userAgent: "*", allow: "/" });
    expect(result.sitemap).toBe(absoluteUrl("/sitemap.xml"));
  });
});
