import { expect, test } from "@playwright/test";

test("pages carry the security headers", async ({ request }) => {
  for (const path of ["/", "/privacy", "/no-such-page"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"], path).toContain("camera=()");
    expect(headers["content-security-policy"], path).toContain("default-src 'self'");
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy-report-only"], path).toBeUndefined();
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});
