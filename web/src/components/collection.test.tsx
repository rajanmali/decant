import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { CollectionItem, MyDetails } from "@/lib/api";
import Collection from "./Collection";
import MyCollection from "./MyCollection";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
  usePathname: () => "/rajan/collection",
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "abc" }) }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const nothing: MyDetails = {
  lists: [],
  format: null,
  rating: null,
  note: null,
  occasions: [],
  angle_override: null,
};

function respondWith(status: number, body: unknown = null) {
  const text = body === null ? null : JSON.stringify(body);
  const fetch = vi.fn().mockImplementation(async () => new Response(text, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const button = (name: string) => screen.getByRole("button", { name });
const pressed = (name: string) => button(name).getAttribute("aria-pressed") === "true";

test("puts a perfume on a list and takes it off", async () => {
  const fetch = respondWith(204);
  render(<MyCollection id={7} saved={nothing} />);
  expect(screen.queryByRole("button", { name: "Decant" })).toBeNull();

  fireEvent.click(button("Owned"));
  await waitFor(() => expect(pressed("Owned")).toBe(true));
  expect(fetch.mock.calls[0][0]).toBe("/api/my/lists/owned/7");
  expect(fetch.mock.calls[0][1].method).toBe("PUT");
  expect(button("Decant")).toBeTruthy(); // only owned perfumes are a bottle, decant or sample

  fireEvent.click(button("Owned"));
  await waitFor(() => expect(pressed("Owned")).toBe(false));
  expect(fetch.mock.calls[1][1].method).toBe("DELETE");
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("saves only what changed, and clears a rating tapped twice", async () => {
  const fetch = respondWith(200);
  render(<MyCollection id={7} saved={{ ...nothing, rating: 4 }} />);

  fireEvent.click(button("4 out of 5"));
  await waitFor(() => expect(pressed("4 out of 5")).toBe(false));
  fireEvent.change(screen.getByLabelText("Your note"), { target: { value: " Warm " } });
  fireEvent.click(button("Save note"));
  await screen.findByText("Note saved");

  expect(fetch.mock.calls.map(([path, request]) => [path, JSON.parse(request.body)])).toEqual([
    ["/api/my/perfumes/7/details", { rating: null }],
    ["/api/my/perfumes/7/details", { note: "Warm" }],
  ]);
});

test("sends the whole set of occasions on each tap", async () => {
  const fetch = respondWith(200);
  render(<MyCollection id={7} saved={{ ...nothing, occasions: ["work"] }} />);

  fireEvent.click(button("Evenings"));
  await waitFor(() => expect(pressed("Evenings")).toBe(true));
  fireEvent.click(button("Work"));
  await waitFor(() => expect(pressed("Work")).toBe(false));

  expect(fetch.mock.calls.map(([, request]) => JSON.parse(request.body))).toEqual([
    { occasions: ["work", "evenings"] },
    { occasions: ["evenings"] },
  ]);
});

test("does not show a change that was not saved", async () => {
  respondWith(500);
  render(<MyCollection id={7} saved={nothing} />);
  fireEvent.click(button("Wishlist"));

  expect((await screen.findByRole("alert")).textContent).toBe("Saving failed. Try again.");
  expect(pressed("Wishlist")).toBe(false);
});

const item: CollectionItem = {
  perfume: {
    id: 7,
    name: "Corner Shop Oud",
    house: "Tiny House",
    year: null,
    concentration: null,
    wheel_family: "Woody Amber",
    mine: false,
  },
  lists: ["owned", "liked"],
  format: "decant",
  rating: 4,
  occasions: ["work", "evenings"],
};

test("shows one list, with how you own it and the rating", async () => {
  respondWith(200, { items: [item] });
  render(await Collection({ list: "owned" }));

  expect(screen.getByRole("link", { name: "Owned 1" }).getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("link", { name: "Wishlist 0" })).toBeTruthy();
  expect(screen.getByText("Tiny House · Decant · Work, Evenings")).toBeTruthy();
  expect(screen.getByRole("img", { name: "Rated 4 out of 5" }).textContent).toBe("★★★★☆");
});

test("says when a list is empty, and asks visitors to sign in", async () => {
  respondWith(200, { items: [item] });
  render(await Collection({ list: "tried" }));
  expect(screen.getByRole("status").textContent).toContain("Nothing on this list yet");
  cleanup();

  respondWith(401);
  render(await Collection({ list: "owned" }));
  expect(screen.getByRole("link", { name: "Sign in" })).toBeTruthy();
});
