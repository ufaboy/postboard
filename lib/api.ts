import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { commentSchema, postSchema, type Comment, type NewComment, type Post, type PostPreview } from "./schemas";
import { toSnippet } from "./text";

const API_URL = process.env.JSONPLACEHOLDER_URL ?? "https://jsonplaceholder.typicode.com";
const TIMEOUT_MS = 8000;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request(path: string, init?: RequestInit): Promise<Response | null> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", ...init?.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError(`jsonplaceholder ${path} responded ${response.status}`, response.status);
  return response;
}

async function requestJson<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T | null> {
  const response = await request(path, init);
  return response ? schema.parse(await response.json()) : null;
}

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

  const posts = await requestJson("/posts", z.array(postSchema.pick({ id: true })));
  return posts?.map((post) => post.id) ?? [];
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
