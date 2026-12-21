import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Wears } from "@/lib/api";
import LogWear from "./LogWear";
import WearHistory from "./WearHistory";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "abc" }) }),
}));

// Late evening, so that a UTC date would give the wrong day somewhere.
beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 2, 2, 23, 30) }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function respondWith(status: number, body: unknown = null) {
  const text = body === null ? null : JSON.stringify(body);
  const fetch = vi.fn().mockImplementation(async () => new Response(text, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const button = (name: string) => screen.getByRole("button", { name });
const sent = (fetch: ReturnType<typeof respondWith>) =>
  fetch.mock.calls.map(([, request]) => JSON.parse(request.body));

test("logs today in one tap, by the user's own clock", async () => {
  const fetch = respondWith(201);
  render(<LogWear id={7} logHref="/rajan/wear-log" />);
  fireEvent.click(button("Wore today"));

  await screen.findByText("Logged for today");
  expect(sent(fetch)).toEqual([{ perfume_id: 7, worn_on: "2026-03-02" }]);
  expect(refresh).toHaveBeenCalled();
});

test("backdates, with an occasion and a note", async () => {
  const fetch = respondWith(201);
  render(<LogWear id={7} logHref="/rajan/wear-log" />);
  fireEvent.click(button("Another day, or add detail"));
  expect(screen.getByLabelText<HTMLInputElement>("Day").max).toBe("2026-03-02");

  fireEvent.change(screen.getByLabelText("Day"), { target: { value: "2026-02-14" } });
  fireEvent.change(screen.getByLabelText("Occasion"), { target: { value: "evenings" } });
  fireEvent.change(screen.getByLabelText("Note about the day"), { target: { value: " Dinner " } });
  fireEvent.click(button("Log it"));

  await screen.findByText(/^Logged for Saturday,? 14 February 2026$/);
  expect(sent(fetch)).toEqual([
    { perfume_id: 7, worn_on: "2026-02-14", occasion: "evenings", note: "Dinner" },
  ]);
});

test("says when a wear was not saved", async () => {
  respondWith(500);
  render(<LogWear id={7} logHref="/rajan/wear-log" />);
  fireEvent.click(button("Wore today"));

  expect((await screen.findByRole("alert")).textContent).toBe("Saving failed. Try again.");
  expect(screen.queryByText("Logged for today")).toBeNull();
});

const perfume = {
  id: 7,
  name: "Corner Shop Oud",
  house: "Tiny House",
  year: null,
  concentration: null,
  wheel_family: "Woody Amber",
  mine: false,
};
const wears: Wears = {
  items: [
    { id: 2, perfume, worn_on: "2026-03-02", occasion: "work", note: "Lasted" },
    { id: 1, perfume, worn_on: "2026-02-14", occasion: null, note: null },
  ],
  total: 2,
  page: 1,
  page_size: 30,
};

test("shows the log by day, and removes an entry only after asking", async () => {
  respondWith(200, wears);
  render(await WearHistory({ page: 1 }));

  expect(screen.getAllByRole("heading").filter((h) => h.tagName === "H2")).toHaveLength(2);
  expect(screen.getByText("Tiny House · Work")).toBeTruthy();
  expect(screen.getByText("Lasted")).toBeTruthy();

  const fetch = respondWith(204);
  fireEvent.click(screen.getAllByRole("button", { name: /^Remove/ })[0]);
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(button("Yes, remove it"));
  await waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(fetch.mock.calls[0][0]).toBe("/api/my/wears/2");
});

test("says when the log is empty, and asks visitors to sign in", async () => {
  respondWith(200, { ...wears, items: [], total: 0 });
  render(await WearHistory({ page: 1 }));
  expect(screen.getByRole("status").textContent).toContain("Nothing logged yet");
  cleanup();

  respondWith(401);
  render(await WearHistory({ page: 1 }));
  expect(screen.getByRole("link", { name: "Sign in" })).toBeTruthy();
});
