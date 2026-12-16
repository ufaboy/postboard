import "server-only";

import { notFound } from "next/navigation";
import { getPost, getPostIds } from "./api";
import { parsePostId } from "./routes";
import type { Post } from "./schemas";
import { capitalize, toSnippet } from "./text";
import { fallbackTo } from "./failures";

const PLACEHOLDER_POST_ID = "0";

export async function postStaticParams(): Promise<{ id: string }[]> {
  const ids = await getPostIds().catch(fallbackTo("post static params", [] as number[]));
  return ids.length > 0 ? ids.map((id) => ({ id: String(id) })) : [{ id: PLACEHOLDER_POST_ID }];
}

export async function findPost(params: Promise<{ id: string }>): Promise<Post | null> {
  const id = parsePostId((await params).id);
  return id === null ? null : getPost(id);
}

export async function requirePost(params: Promise<{ id: string }>): Promise<Post> {
  return (await findPost(params)) ?? notFound();
}

export function postDescription(post: Post): string {
  return capitalize(toSnippet(post.body, 155));
}
