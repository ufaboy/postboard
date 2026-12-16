"use server";

import { z } from "zod";
import { createComment, getPost, getPostPreviews } from "@/lib/api";
import { ApiError } from "@/lib/jsonplaceholder";
import { parsePostId, POSTS_PER_PAGE } from "@/lib/routes";
import { newCommentSchema, toFieldErrors, type Comment, type FieldErrors, type PostPreview } from "@/lib/schemas";

const pageSchema = z.int().min(1).max(1000);
const postIdSchema = z.int().refine((id) => parsePostId(String(id)) === id);

export async function loadPostsPage(page: number): Promise<{ posts: PostPreview[]; total: number }> {
  const validPage = pageSchema.parse(page);
  return getPostPreviews((validPage - 1) * POSTS_PER_PAGE, POSTS_PER_PAGE);
}

export type AddCommentResult =
  | { status: "success"; comment: Comment }
  | { status: "error"; message: string; fieldErrors?: FieldErrors };

export async function addComment(postId: number, input: unknown): Promise<AddCommentResult> {
  const parsedId = postIdSchema.safeParse(postId);
  const parsed = newCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error) };
  }
  if (!parsedId.success || !(await getPost(parsedId.data))) {
    return { status: "error", message: "This post does not exist." };
  }

  try {
    return { status: "success", comment: await createComment(parsedId.data, parsed.data) };
  } catch (error) {
    if (error instanceof ApiError || error instanceof DOMException) {
      return { status: "error", message: "The comment service is unavailable. Please try again." };
    }
    throw error;
  }
}
