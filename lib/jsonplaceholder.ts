import { z } from "zod";
import { postSchema } from "./schemas";

const API_URL = process.env.JSONPLACEHOLDER_URL ?? "https://jsonplaceholder.typicode.com";
const TIMEOUT_MS = 8000;

export type ApiFailure = "network" | "timeout" | "http" | "invalid-response" | "not-found";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly kind: ApiFailure,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ApiError";
  }
}

function isTimeout(error: unknown): boolean {
  return error instanceof DOMException && error.name === "TimeoutError";
}

export async function request(path: string, init?: RequestInit): Promise<Response | null> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { Accept: "application/json", ...init?.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    if (isTimeout(cause)) throw new ApiError(`jsonplaceholder ${path} timed out`, "timeout", undefined, { cause });
    throw new ApiError(`jsonplaceholder ${path} is unreachable`, "network", undefined, { cause });
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError(`jsonplaceholder ${path} responded ${response.status}`, "http", response.status);
  return response;
}

export async function readJson<T>(response: Response, path: string, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await response.json();
  } catch (cause) {
    const kind = isTimeout(cause) ? "timeout" : "invalid-response";
    throw new ApiError(`jsonplaceholder ${path} sent an unreadable body`, kind, response.status, { cause });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(`jsonplaceholder ${path} sent an unexpected shape`, "invalid-response", response.status, {
      cause: parsed.error,
    });
  }
  return parsed.data;
}

export async function requestJson<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T | null> {
  const response = await request(path, init);
  return response ? readJson(response, path, schema) : null;
}

export async function fetchPostIds(): Promise<number[]> {
  const posts = await requestJson("/posts", z.array(postSchema.pick({ id: true })));
  return posts?.map((post) => post.id) ?? [];
}
