import { describe, expect, it } from "vitest";
import { cannotExist } from "./missing";

describe("cannotExist", () => {
  it.each(["/sitemap.xml", "/.env", "/wp-admin.php", "/A", "/a", "/-abc", "/under_score"])(
    "%s cannot be a page",
    (path) => expect(cannotExist(path)).toBe(true),
  );

  it.each([
    "/perfumes/abc",
    "/perfumes/0",
    "/perfumes/1.5",
    "/perfumes/-1",
    "/perfumes/999999999999",
  ])("%s cannot be a perfume", (path) => expect(cannotExist(path)).toBe(true));

  it.each([
    "/",
    "/demo",
    "/demo-user/collection",
    "/sign-in/verify",
    "/collection",
    "/privacy",
    "/perfumes/123",
    "/perfumes/123/edit",
    "/favicon.ico",
    "/robots.txt",
    "/icons/icon-192.png",
    "/manifest.webmanifest",
    "/api/health",
  ])("%s is left alone", (path) => expect(cannotExist(path)).toBe(false));
});
