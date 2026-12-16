"use server";

import { z } from "zod";
import { createComment, getPost, getPostPreviewPage } from "@/lib/api";
import { logFailure, type Failure } from "@/lib/failures";
import { parsePage, parsePostId } from "@/lib/routes";
import { newCommentSchema, toFieldErrors, type Comment, type FieldErrors, type PostPreviewPage } from "@/lib/schemas";

const pageSchema = z.int().refine((page) => parsePage(String(page)) === page);
const postIdSchema = z.int().refine((id) => parsePostId(String(id)) === id);

const COMMENT_FAILURE_MESSAGES: Record<Failure, string> = {
  "not-found": "This post does not exist.",
  timeout: "JSONPlaceholder did not answer in time. Please try again.",
  network: "The comment service is unavailable. Please try again.",
  http: "The comment service is unavailable. Please try again.",
  "invalid-response": "The comment service sent an unexpected answer. Please try again.",
  unexpected: "Something went wrong on our side. Please try again.",
};

export async function loadPostsPage(page: number): Promise<PostPreviewPage> {
  const validPage = pageSchema.parse(page);
  try {
    return await getPostPreviewPage(validPage);
  } catch (error) {
    logFailure(`loadPostsPage(${validPage})`, error);
    throw error;
  }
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
  if (!parsedId.success) return { status: "error", message: COMMENT_FAILURE_MESSAGES["not-found"] };

  try {
    if (!(await getPost(parsedId.data))) return { status: "error", message: COMMENT_FAILURE_MESSAGES["not-found"] };
    return { status: "success", comment: await createComment(parsedId.data, parsed.data) };
  } catch (error) {
    return { status: "error", message: COMMENT_FAILURE_MESSAGES[logFailure(`addComment(${parsedId.data})`, error)] };
  }
}
