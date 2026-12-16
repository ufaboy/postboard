import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { fallbackTo } from "./failures";
import { ApiError, fetchPostIds, readJson, request, requestJson } from "./jsonplaceholder";
import { toPage } from "./pagination";
import { POSTS_PER_PAGE } from "./routes";
import { commentSchema, postSchema, type Comment, type NewComment, type Post, type PostPreviewPage } from "./schemas";
import { toSnippet } from "./text";

async function getPostPage(page: number) {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");

  const start = (page - 1) * POSTS_PER_PAGE;
  const path = `/posts?_start=${start}&_limit=${POSTS_PER_PAGE + 1}`;
  const response = await request(path);
  if (!response) throw new ApiError("Post list is unavailable", "not-found", 404);
  const fetched = await readJson(response, path, z.array(postSchema));
  return toPage(fetched, start, POSTS_PER_PAGE, response.headers.get("x-total-count"));
}

export async function getPostPreviewPage(page: number): Promise<PostPreviewPage> {
  const { items: posts, total, hasMore } = await getPostPage(page);

  const commentCounts = await Promise.all(
    posts.map((post) =>
      getComments(post.id)
        .then((comments) => comments.length)
        .catch(fallbackTo(`comment count for post ${post.id}`, null)),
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
    hasMore,
  };
}

export async function getPostIds(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");

  return fetchPostIds();
}

export async function getPost(id: number): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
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
  if (!comment) throw new ApiError(`Post ${postId} does not accept comments`, "not-found", 404);
  return comment;
}
