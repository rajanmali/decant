import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { loadPage } from "@/lib/navigate";
import type { CollectionItem } from "@/lib/api";
import Collection from "./Collection";
import ScentWheel from "./ScentWheel";
import StartDemo from "./StartDemo";

vi.mock("@/lib/navigate", () => ({ loadPage: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/demo/collection",
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "abc" }) }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const item: CollectionItem = {
  perfume: {
    id: 7,
    name: "Corner Shop Oud",
    house: "Tiny House",
    year: null,
    concentration: null,
    wheel_family: "Woods",
    mine: false,
  },
  lists: ["owned"],
  format: null,
  rating: null,
  occasions: [],
};

test("starts the demo and goes to its wheel", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", fetch);
  render(<StartDemo />);

  fireEvent.click(screen.getByRole("button", { name: "Start the demo" }));

  await vi.waitFor(() => expect(loadPage).toHaveBeenCalledWith("/profile"));
  expect(fetch).toHaveBeenCalledWith("/api/auth/demo", { method: "POST" });
});

test("says when the demo cannot be started", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
  render(<StartDemo />);

  fireEvent.click(screen.getByRole("button", { name: "Start the demo" }));

  expect((await screen.findByRole("alert")).textContent).toContain("could not be started");
  expect(loadPage).not.toHaveBeenCalled();
});

test("offers nothing to change in the demo collection", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      Response.json(url.endsWith("/me") ? { is_demo: true } : { items: [item] }),
    ),
  );
  render(await Collection({ list: "owned" }));

  expect(screen.getByRole("link", { name: /Corner Shop Oud/ })).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

test("cannot move perfumes on a read-only wheel", () => {
  const placed = {
    perfume: item.perfume,
    family: "Woods" as const,
    wheel_secondary_family: null,
    lists: item.lists,
    angle: 167.14,
  };
  render(<ScentWheel families={["Woods"]} items={[placed]} readOnly />);

  expect(screen.queryByRole("button", { name: /Move/ })).toBeNull();
});
