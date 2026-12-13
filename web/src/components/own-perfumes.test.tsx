import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import schema from "../../openapi.json";
import type { PerfumeDetail } from "@/lib/api";
import { FAMILY_GROUPS } from "@/lib/families";
import { loadPage } from "@/lib/navigate";
import OwnActions from "./OwnActions";
import PerfumeDetails from "./PerfumeDetails";
import PerfumeForm from "./PerfumeForm";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "abc" }) }),
}));
vi.mock("@/lib/navigate", () => ({ loadPage: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), notFound: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const mine: PerfumeDetail = {
  id: 7,
  name: "Corner Shop Oud",
  house: "Tiny House",
  house_country: null,
  year: null,
  concentration: null,
  wheel_family: "Woody Amber",
  wheel_secondary_family: null,
  mine: true,
  seasons: [],
  times_of_day: [],
  description: null,
  pyramid: {
    top: [
      { name: "Fig", material_family: null },
      { name: "Lemon", material_family: null },
    ],
    heart: [],
    base: [],
    unspecified: [],
  },
};

function respondWith(status: number, body: unknown = null) {
  const text = body === null ? null : JSON.stringify(body);
  const fetch = vi.fn().mockResolvedValue(new Response(text, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

test("offers the same families as the API", () => {
  const expected = schema.components.schemas.OwnPerfumeIn.properties.wheel_family.enum;
  expect(Object.values(FAMILY_GROUPS).flat()).toEqual(expected);
});

test("adds a perfume and opens it", async () => {
  const fetch = respondWith(201, mine);
  render(<PerfumeForm />);
  type("Name", " Corner Shop Oud ");
  type("House", "Tiny House");
  type("Scent family", "Woody Amber");
  type("Top notes", "Fig, lemon, ,");
  press("Add perfume");

  await waitFor(() => expect(loadPage).toHaveBeenCalledWith("/perfumes/7"));
  const [path, request] = fetch.mock.calls[0];
  expect([path, request.method]).toEqual(["/api/my/perfumes", "POST"]);
  expect(JSON.parse(request.body)).toEqual({
    name: "Corner Shop Oud",
    house: "Tiny House",
    wheel_family: "Woody Amber",
    wheel_secondary_family: null,
    concentration: null,
    year: null,
    pyramid: { top: ["Fig", "lemon"], heart: [], base: [], unspecified: [] },
  });
});

test("saves changes, keeping what was not touched", async () => {
  const fetch = respondWith(200, mine);
  render(<PerfumeForm perfume={mine} />);
  type("Year", "2024");
  press("Save changes");

  await waitFor(() => expect(loadPage).toHaveBeenCalled());
  const [path, request] = fetch.mock.calls[0];
  expect([path, request.method]).toEqual(["/api/my/perfumes/7", "PUT"]);
  expect(JSON.parse(request.body)).toMatchObject({
    year: 2024,
    pyramid: { top: ["Fig", "Lemon"] },
  });
});

test("says what went wrong when saving is refused", async () => {
  respondWith(422);
  render(<PerfumeForm perfume={mine} />);
  press("Save changes");

  expect((await screen.findByRole("alert")).textContent).toContain("Check the fields");
  expect(loadPage).not.toHaveBeenCalled();
});

test("asks before deleting", async () => {
  const fetch = respondWith(204);
  render(<OwnActions id={7} />);
  press("Delete");
  expect(fetch).not.toHaveBeenCalled();
  press("Yes, delete it");

  await waitFor(() => expect(loadPage).toHaveBeenCalledWith("/"));
  expect(fetch.mock.calls[0]).toEqual(["/api/my/perfumes/7", { method: "DELETE" }]);
});

test("sends the cookie, and marks your own perfume", async () => {
  const saved = {
    lists: [],
    format: null,
    rating: null,
    note: null,
    occasions: [],
    family_override: null,
  };
  const fetch = vi
    .fn()
    .mockImplementation(async (url: string) =>
      Response.json(url.endsWith("/details") ? saved : mine),
    );
  vi.stubGlobal("fetch", fetch);
  render(await PerfumeDetails({ id: "7" }));

  expect(screen.getByText("Added by you. Only you can see it.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href")).toBe("/perfumes/7/edit");
  for (const [, request] of fetch.mock.calls) {
    expect(request.headers).toEqual({ cookie: "decant_session=abc" });
  }
});
