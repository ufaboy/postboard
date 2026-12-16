import { z } from "zod";
import { postSchema } from "./schemas";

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

export async function request(path: string, init?: RequestInit): Promise<Response | null> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", ...init?.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError(`jsonplaceholder ${path} responded ${response.status}`, response.status);
  return response;
}

export async function requestJson<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T | null> {
  const response = await request(path, init);
  return response ? schema.parse(await response.json()) : null;
}

export async function fetchPostIds(): Promise<number[]> {
  const posts = await requestJson("/posts", z.array(postSchema.pick({ id: true })));
  return posts?.map((post) => post.id) ?? [];
}
