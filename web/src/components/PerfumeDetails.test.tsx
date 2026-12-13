import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { PerfumeDetail } from "@/lib/api";
import PerfumeDetails from "./PerfumeDetails";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const libre: PerfumeDetail = {
  id: 1,
  name: "Libre",
  house: "Yves Saint Laurent",
  house_country: "France",
  year: 2019,
  concentration: "eau-de-parfum",
  wheel_family: "Floral",
  mine: false,
  wheel_secondary_family: "Citrus",
  seasons: ["spring", "summer", "autumn"],
  times_of_day: [],
  description: null,
  pyramid: {
    top: [{ name: "Mandarin", material_family: null }],
    heart: [],
    base: [],
    unspecified: [],
  },
};

function respondWith(body: unknown, status = 200) {
  // The visitor is signed out, so asking for their own details is refused.
  const fetch = vi.fn(async (url: string) =>
    url.endsWith("/details")
      ? new Response(null, { status: 401 })
      : Response.json(body, { status }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

test("shows the perfume, leaving out what it does not have", async () => {
  respondWith(libre);
  render(await PerfumeDetails({ id: "1" }));

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Libre");
  expect(screen.getByRole("link", { name: "Sign in" })).toBeTruthy();
  expect(screen.getByText("Eau de Parfum · 2019")).toBeTruthy();
  expect(screen.getByText("Floral, leaning Citrus")).toBeTruthy();
  expect(screen.getByText("spring, summer and autumn")).toBeTruthy();
  expect(screen.queryByText("Time of day")).toBeNull();
  expect(screen.getByRole("heading", { name: "Top notes" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Heart notes" })).toBeNull();
});

test("lists notes flatly when there is no pyramid", async () => {
  respondWith({
    ...libre,
    pyramid: { ...libre.pyramid, top: [], unspecified: [{ name: "Oud", material_family: null }] },
  });
  render(await PerfumeDetails({ id: "1" }));

  const section = screen.getByRole("region", { name: "Notes" });
  expect(within(section).getByRole("heading", { level: 3 }).textContent).toBe(
    "Listed without a pyramid",
  );
  expect(within(section).getByRole("listitem").textContent).toBe("Oud");
});

test("is not found when the API says so", async () => {
  respondWith({ detail: "Perfume not found" }, 404);
  await expect(PerfumeDetails({ id: "999999" })).rejects.toThrow("404");
});

test.each(["abc", "0", "-1", "1/../2", "99999999999"])(
  "does not ask the API about the id %s",
  async (id) => {
    const fetch = respondWith(libre);
    await expect(PerfumeDetails({ id })).rejects.toThrow("404");
    expect(fetch).not.toHaveBeenCalled();
  },
);
