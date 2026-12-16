import { describe, expect, it } from "vitest";
import { commentSchema, newCommentSchema, toFieldErrors } from "@/lib/schemas";

describe("newCommentSchema", () => {
  it("accepts and trims a valid comment", () => {
    const result = newCommentSchema.parse({ email: " a@b.co ", body: "  Ten chars at least " });
    expect(result).toEqual({ email: "a@b.co", body: "Ten chars at least" });
  });

  it("reports one message per invalid field", () => {
    const result = newCommentSchema.safeParse({ email: "nope", body: "short" });
    expect(result.success).toBe(false);
    expect(toFieldErrors(result.error!)).toEqual({
      email: "Enter a valid email",
      body: "Comment must be at least 10 characters",
    });
  });
});

describe("commentSchema", () => {
  it("coerces the string postId jsonplaceholder returns from POST", () => {
    const comment = commentSchema.parse({ postId: "1", id: 501, name: "t", email: "a@b.co", body: "hello" });
    expect(comment.postId).toBe(1);
  });
});
