import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { securityHeaders } from "@/lib/security-headers";

function header(isDev: boolean, key: string): string | undefined {
  return securityHeaders(isDev).find((entry) => entry.key === key)?.value;
}

describe("security headers", () => {
  it("forbids framing, plugins and foreign form targets", () => {
    const csp = header(false, "Content-Security-Policy");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(header(false, "X-Frame-Options")).toBe("DENY");
    expect(header(false, "X-Content-Type-Options")).toBe("nosniff");
  });

  it("allows eval only in development", () => {
    expect(header(false, "Content-Security-Policy")).not.toContain("'unsafe-eval'");
    expect(header(true, "Content-Security-Policy")).toContain("'unsafe-eval'");
  });

  it("applies to every path", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    expect(rules).toEqual([{ source: "/:path*", headers: securityHeaders(false) }]);
  });
});
