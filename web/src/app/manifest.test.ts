import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import manifest from "./manifest";

test("the manifest has what browsers need to offer installing", () => {
  const { name, start_url, display, icons } = manifest();
  expect(name).toBe("Decant");
  expect(start_url).toBe("/");
  expect(display).toBe("standalone");
  // Chrome wants a 192px and a 512px icon.
  expect(icons?.map((icon) => icon.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons?.some((icon) => icon.purpose === "maskable")).toBe(true);
});

test("every icon in the manifest is a file that exists", () => {
  for (const icon of manifest().icons ?? []) {
    expect(existsSync(join(process.cwd(), "public", icon.src)), icon.src).toBe(true);
  }
});
