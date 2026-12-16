import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { ApiError, fetchPostIds, request, requestJson } from "./jsonplaceholder";
import { commentSchema, postSchema, type Comment, type NewComment, type Post, type PostPreview } from "./schemas";
import { toSnippet } from "./text";

export async function getPostPreviews(start: number, limit: number): Promise<{ posts: PostPreview[]; total: number }> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");

  const response = await request(`/posts?_start=${start}&_limit=${limit}`);
  if (!response) throw new ApiError("Post list is unavailable", 404);
  const posts = z.array(postSchema).parse(await response.json());
  const total = Number(response.headers.get("x-total-count")) || start + posts.length;

  const commentCounts = await Promise.all(
    posts.map((post) =>
      getComments(post.id)
        .then((comments) => comments.length)
        .catch(() => null),
    ),
  );

  return {
    posts: posts.map(({ id, userId, title, body }, index) => ({
      id,
      userId,
      title,
      snippet: toSnippet(body),
      commentCount: commentCounts[index],
    })),
    total,
  };
}

export async function getPostIds(): Promise<number[]> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");

  return fetchPostIds();
}

export async function getPost(id: number): Promise<Post | null> {
  "use cache";
  cacheLife("days");
  cacheTag("posts", `post-${id}`);

  return requestJson(`/posts/${id}`, postSchema);
}

export async function getComments(postId: number): Promise<Comment[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(`post-${postId}-comments`);

  return (await requestJson(`/posts/${postId}/comments`, z.array(commentSchema))) ?? [];
}

export async function createComment(postId: number, input: NewComment): Promise<Comment> {
  const comment = await requestJson(`/posts/${postId}/comments`, commentSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ ...input, postId }),
  });
  if (!comment) throw new ApiError(`Post ${postId} does not accept comments`, 404);
  return comment;
}
