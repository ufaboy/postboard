import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, requestJson } from "@/lib/jsonplaceholder";
import { failureKind } from "@/lib/failures";

const schema = z.object({ id: z.number() });

function respond(body: BodyInit | null, status = 200) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status })));
}

async function failure(promise: Promise<unknown>) {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiError);
  return failureKind(error);
}

afterEach(() => vi.unstubAllGlobals());

describe("jsonplaceholder client", () => {
  it("parses a valid answer and treats 404 as a missing resource", async () => {
    respond(JSON.stringify({ id: 1 }));
    expect(await requestJson("/x", schema)).toEqual({ id: 1 });
    respond(null, 404);
    expect(await requestJson("/x", schema)).toBeNull();
  });

  it("tells network errors, timeouts, HTTP errors and bad answers apart", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    expect(await failure(requestJson("/x", schema))).toBe("network");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")));
    expect(await failure(requestJson("/x", schema))).toBe("timeout");

    respond("oops", 503);
    expect(await failure(requestJson("/x", schema))).toBe("http");

    respond("not json");
    expect(await failure(requestJson("/x", schema))).toBe("invalid-response");

    respond(JSON.stringify({ id: "1" }));
    expect(await failure(requestJson("/x", schema))).toBe("invalid-response");
  });

  it("calls anything else unexpected", () => {
    expect(failureKind(new Error("boom"))).toBe("unexpected");
    expect(failureKind("boom")).toBe("unexpected");
  });
});
