import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Picks from "./Picks";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "abc" }) }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function respondWith(status: number, body: unknown = null) {
  const text = body === null ? null : JSON.stringify(body);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(async () => new Response(text, { status })),
  );
}

const perfume = {
  id: 7,
  name: "Cool Water",
  house: "Davidoff",
  year: null,
  concentration: null,
  wheel_family: "Aromatic",
  mine: false,
};

test("links each pick and says which notes it shares", async () => {
  const notes = ["Salt", "Mint", "Neroli", "Lavender", "Cedar", "Musk"];
  respondWith(200, { based_on: 3, items: [{ perfume, shared_notes: notes }] });
  render(await Picks());

  expect(screen.getByRole("link", { name: /Cool Water/ }).getAttribute("href")).toBe("/perfumes/7");
  expect(
    screen.getByText("Davidoff · Shares salt, mint, neroli, lavender and 2 more"),
  ).toBeTruthy();
  expect(screen.getByText(/the 3 perfumes you own or like/)).toBeTruthy();
});

test("shows nothing when there are no picks or you are signed out", async () => {
  respondWith(200, { based_on: 0, items: [] });
  const empty = render(await Picks());
  expect(empty.container.innerHTML).toBe("");

  respondWith(401);
  const out = render(await Picks());
  expect(out.container.innerHTML).toBe("");
});

test("says 1 perfume, not 1 perfumes", async () => {
  respondWith(200, { based_on: 1, items: [{ perfume, shared_notes: ["Salt", "Mint"] }] });
  render(await Picks());

  expect(screen.getByText(/the 1 perfume you own or like/)).toBeTruthy();
});
