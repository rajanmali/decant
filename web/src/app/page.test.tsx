import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import Results from "@/components/Results";
import SearchForm from "@/components/SearchForm";
import type { SearchResults } from "@/lib/api";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.1" }),
}));

afterEach(() => {
  cleanup();
  replace.mockClear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function respondWith(body: Partial<SearchResults>, status = 200) {
  const results = { items: [], total: 0, page: 1, page_size: 24, ...body };
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(results), { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const libre = {
  id: 1,
  name: "Libre",
  house: "Yves Saint Laurent",
  year: null,
  concentration: "eau-de-parfum",
  wheel_family: "Floral",
  mine: false,
};

test("the search box is labelled and keeps the current search", () => {
  render(<SearchForm q="libre" />);
  const input = screen.getByRole("searchbox", { name: "Search by perfume or house" });
  expect((input as HTMLInputElement).value).toBe("libre");
});

test("lists what the API returns", async () => {
  const fetch = respondWith({ items: [libre], total: 1 });
  render(await Results({ q: "libre & co", page: 1 }));

  expect(screen.getByRole("heading", { name: "Libre" })).toBeTruthy();
  expect(screen.getByText("Yves Saint Laurent · Eau de Parfum")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("1 perfume");
  expect(screen.queryByRole("navigation")).toBeNull();
  expect(fetch.mock.calls[0][0]).toContain("q=libre+%26+co&page=1");
});

test("links to the neighbouring pages", async () => {
  respondWith({ items: [libre], total: 60, page: 2 });
  render(await Results({ q: "rose", page: 2 }));

  expect(screen.getByRole("link", { name: "Previous" }).getAttribute("href")).toBe("/?q=rose");
  expect(screen.getByRole("link", { name: "Next" }).getAttribute("href")).toBe("/?q=rose&page=3");
});

test("says when nothing matches", async () => {
  respondWith({});
  render(await Results({ q: "zzzz", page: 1 }));
  expect(screen.getByRole("status").textContent).toContain("No perfumes match “zzzz”");
});

test("offers the first page when the page number is too high", async () => {
  respondWith({ total: 3, page: 9 });
  render(await Results({ q: "", page: 9 }));
  expect(screen.getByRole("link", { name: "Back to the first page" }).getAttribute("href")).toBe(
    "/",
  );
});

test("throws, so the error page shows, when the API fails", async () => {
  respondWith({}, 500);
  await expect(Results({ q: "", page: 1 })).rejects.toThrow("500");
});

test("tells the API who is searching, so each visitor has their own limit", async () => {
  const fetch = respondWith({});
  render(await Results({ q: "", page: 1 }));
  expect(fetch.mock.calls[0][1].headers.get("x-forwarded-for")).toBe("203.0.113.1");
});

test("says when this visitor has searched too often", async () => {
  respondWith({}, 429);
  render(await Results({ q: "libre", page: 1 }));
  expect(screen.getByRole("status").textContent).toContain("Too many searches");
});

test("searches after you stop typing, once, without adding to the history", () => {
  vi.useFakeTimers();
  render(<SearchForm />);
  const box = screen.getByRole("searchbox");

  for (const value of ["s", "sa", "san"]) fireEvent.change(box, { target: { value } });
  expect(replace).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(300);
  });
  expect(replace).toHaveBeenCalledTimes(1);
  expect(replace).toHaveBeenCalledWith("/?q=san", { scroll: false });
});

test("clearing the box goes back to the plain search page", () => {
  vi.useFakeTimers();
  render(<SearchForm q="libre" />);

  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "  " } });
  act(() => {
    vi.advanceTimersByTime(300);
  });
  expect(replace).toHaveBeenCalledWith("/", { scroll: false });
});
