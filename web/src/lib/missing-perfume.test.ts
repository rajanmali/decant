import { describe, expect, it, vi } from "vitest";
import { isUnknownPerfume, perfumeIdOf } from "./missing-perfume";

const reply = (status: number) => vi.fn(async () => new Response("{}", { status }));

describe("perfumeIdOf", () => {
  it("finds the id of a perfume page", () => expect(perfumeIdOf("/perfumes/12")).toBe("12"));
  it.each(["/perfumes/12/edit", "/perfumes", "/perfumes/abc", "/perfumes/0", "/demo/12", "/"])(
    "ignores %s",
    (path) => expect(perfumeIdOf(path)).toBeNull(),
  );
});

describe("isUnknownPerfume", () => {
  it("is true when the API says 404", async () => {
    expect(await isUnknownPerfume("9", undefined, "http://api", reply(404))).toBe(true);
  });
  it("is false when the perfume exists", async () => {
    expect(await isUnknownPerfume("9", undefined, "http://api", reply(200))).toBe(false);
  });
  it.each([500, 502, 429, 401])("fails open on %s", async (status) => {
    expect(await isUnknownPerfume("9", undefined, "http://api", reply(status))).toBe(false);
  });
  it("fails open when the API cannot be reached", async () => {
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await isUnknownPerfume("9", undefined, "http://api", down)).toBe(false);
  });
  it("forwards the visitor's session and asks for the right perfume", async () => {
    const fetchFn = reply(200);
    await isUnknownPerfume("9", "abc def", "http://api", fetchFn);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api/api/perfumes/9");
    expect(init.headers).toEqual({ cookie: "decant_session=abc%20def" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
  it("sends no cookie when signed out", async () => {
    const fetchFn = reply(404);
    await isUnknownPerfume("9", undefined, "http://api", fetchFn);
    expect((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toEqual({});
  });
});
