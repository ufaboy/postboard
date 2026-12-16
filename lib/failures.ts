import type { ApiFailure } from "./jsonplaceholder";

export type Failure = ApiFailure | "unexpected";

const API_FAILURES = new Set<string>(["network", "timeout", "http", "invalid-response", "not-found"]);

export function failureKind(error: unknown): Failure {
  if (error instanceof Error && error.name === "ApiError" && "kind" in error && API_FAILURES.has(String(error.kind))) {
    return error.kind as ApiFailure;
  }
  return "unexpected";
}

export function logFailure(context: string, error: unknown): Failure {
  const kind = failureKind(error);
  const detail = error instanceof Error ? error.message : String(error);
  if (kind === "unexpected") console.error(`[postboard] ${context} failed unexpectedly:`, error);
  else console.warn(`[postboard] ${context} failed (${kind}): ${detail}`);
  return kind;
}

export function fallbackTo<T>(context: string, value: T): (error: unknown) => T {
  return (error) => {
    logFailure(context, error);
    return value;
  };
}
