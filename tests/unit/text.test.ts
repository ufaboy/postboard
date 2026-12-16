import { describe, expect, it } from "vitest";
import { authorLabel, capitalize, countLabel, initials, postNumber, toParagraphs, toSnippet } from "@/lib/text";

describe("toSnippet", () => {
  it("keeps short text intact and flattens whitespace", () => {
    expect(toSnippet("quia et\nsuscipit", 50)).toBe("quia et suscipit");
  });

  it("cuts on a word boundary and adds an ellipsis", () => {
    const snippet = toSnippet("alpha beta gamma delta epsilon zeta", 20);
    expect(snippet).toBe("alpha beta gamma…");
    expect(snippet.length).toBeLessThanOrEqual(21);
  });
});

describe("text helpers", () => {
  it("capitalizes the first letter", () => {
    expect(capitalize("sunt aut facere")).toBe("Sunt aut facere");
  });

  it("splits a body into capitalized paragraphs", () => {
    expect(toParagraphs("first line\n\nsecond line\n")).toEqual(["First line", "Second line"]);
  });

  it("builds initials from an email", () => {
    expect(initials("Eliseo@gardner.biz")).toBe("EG");
  });

  it("pluralizes counts", () => {
    expect(countLabel(0, "comment")).toBe("0 comments");
    expect(countLabel(1, "comment")).toBe("1 comment");
    expect(countLabel(5, "comment")).toBe("5 comments");
  });

  it("labels an author by id", () => {
    expect(authorLabel(3)).toBe("User 3");
  });
});

describe("postNumber", () => {
  it("pads the id to three digits", () => {
    expect(postNumber(7)).toBe("No. 007");
    expect(postNumber(100)).toBe("No. 100");
  });
});
