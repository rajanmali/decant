import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// Next.js serves public/ from disk at run time, so the production image must copy it.
// Without it the app icons 404 and the sign-in email logo breaks (issue 154).
test("the production image copies public/", () => {
  const dockerfile = readFileSync(join(process.cwd(), "Dockerfile.prod"), "utf8");
  expect(dockerfile).toMatch(/^COPY .*\/app\/public .*\.\/public\s*$/m);
});

test("the sign-in email logo exists in public/", () => {
  const email = readFileSync(join(process.cwd(), "..", "api", "app", "email.py"), "utf8");
  const match = email.match(/\/(email-ring\.png)/);
  expect(match, "email.py no longer names the logo").not.toBeNull();
  expect(existsSync(join(process.cwd(), "public", match![1]))).toBe(true);
});
