// @vitest-environment node
import * as Sentry from "@sentry/node";
import { afterEach, expect, test, vi } from "vitest";
import { report, start } from "./monitoring";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("nothing is set up without a key", async () => {
  vi.stubEnv("SENTRY_DSN", "");
  start();
  await report(new Error("unused"), "/");

  expect(Sentry.isInitialized()).toBe(false);
});

test("a report has the route and the kind of error, and not its message", async () => {
  vi.stubEnv("SENTRY_DSN", "https://public@sentry.invalid/1");
  const sent: string[] = [];
  // Keeps what would have been sent to Sentry.
  start(() => ({
    send: async (envelope) => {
      sent.push(JSON.stringify(envelope));
      return {};
    },
    flush: async () => true,
  }));
  // Put together while running, so it is not in any source line.
  const secret = `message-${7 * 6}`;

  await report(new TypeError(secret), "/perfumes/[id]");

  const reports = sent.join("");
  expect(reports).toContain("TypeError");
  expect(reports).toContain("/perfumes/[id]");
  expect(reports).not.toContain(secret);
  expect(reports).not.toContain('"request"');
  expect(reports).not.toContain('"breadcrumbs"');
});
