import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { WheelItem } from "@/lib/api";
import { FAMILY_GROUPS } from "@/lib/families";
import { angleAt, familyAt, placeLabels, SHADES, wrap } from "@/lib/wheel";
import ScentWheel from "./ScentWheel";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const families = Object.values(FAMILY_GROUPS).flat();

function item(id: number, changes: Partial<WheelItem> = {}): WheelItem {
  return {
    perfume: {
      id,
      name: `Perfume ${id}`,
      house: "A House",
      year: null,
      concentration: null,
      wheel_family: "Woods",
      mine: false,
    },
    family: "Woods",
    wheel_secondary_family: null,
    lists: ["owned"],
    angle: 167.14,
    ...changes,
  };
}

test("shows owned perfumes until another list is turned on", () => {
  const wished = item(2, { lists: ["wishlist"], wheel_secondary_family: "Amber" });
  render(<ScentWheel families={families} items={[item(1), wished]} />);
  const woods = () => within(screen.getByRole("region", { name: "Woods" }));

  expect(woods().getByText("Perfume 1")).toBeTruthy();
  expect(woods().queryByText("Perfume 2")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Wishlist 1" }));
  expect(woods().getByText("Perfume 2")).toBeTruthy();
  expect(woods().getByText("A House · Leans Amber · Wishlist")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Owned 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Wishlist 1" }));
  expect(screen.queryByRole("region", { name: "Woods" })).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Nothing to place");
});

test("counts the perfumes shown in each family, most first", () => {
  const items = [
    item(1, { family: "Citrus" }),
    item(2),
    item(3),
    item(4, { family: "Amber", lists: ["wishlist"] }),
  ];
  render(<ScentWheel families={families} items={items} />);
  const rows = () =>
    within(screen.getByRole("region", { name: "Family breakdown" }))
      .getAllByRole("listitem")
      .map((row) => row.textContent);

  expect(rows()).toEqual(["Woods2", "Citrus1"]);

  fireEvent.click(screen.getByRole("button", { name: "Wishlist 1" }));
  expect(rows()).toEqual(["Woods2", "Amber1", "Citrus1"]);
});

test("keeps crowded labels apart and inside the picture", () => {
  const crowd = Array.from({ length: 20 }, (_, id) => item(id));

  const { height, labels } = placeLabels(crowd);

  const ys = labels.map((label) => label.y).sort((a, b) => a - b);
  ys.slice(1).forEach((y, index) => expect(y - ys[index]).toBeGreaterThanOrEqual(26));
  expect(ys[0]).toBeGreaterThanOrEqual(14);
  expect(ys.at(-1)).toBeLessThanOrEqual(height - 14);
});

test("fits a name on two short lines", () => {
  expect(wrap("Aventus")).toEqual(["Aventus"]);
  expect(wrap("Baccarat Rouge 540")).toEqual(["Baccarat", "Rouge 540"]);
  expect(wrap("The Very Long Name Of A Perfume")).toEqual(["The Very Long", "Name Of A…"]);
});

test("every shade is light enough for the dark family names", () => {
  const light = (colour: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const value = parseInt(colour.slice(at, at + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const shade of Object.values(SHADES))
    expect((light(shade) + 0.05) / (light("#26221c") + 0.05)).toBeGreaterThan(4.5);
});

test("reads an angle from where the wheel was touched", () => {
  expect(angleAt(0, -10)).toBe(0); // straight up
  expect(angleAt(10, 0)).toBe(90);
  expect(angleAt(0, 10)).toBe(180);
  expect(angleAt(-10, 0)).toBe(270);
  expect(familyAt(0, families)).toBe("Floral");
  expect(familyAt(300, families)).toBe("Water");
});

test("moves a perfume and saves where it was put", async () => {
  const fetch = vi.fn().mockImplementation(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  render(<ScentWheel families={families} items={[item(1)]} />);
  const move = () => screen.getByRole("button", { name: "Move Perfume 1 on the wheel" });
  const saved = () => JSON.parse(fetch.mock.lastCall![1].body);

  fireEvent.click(move());
  const slider = screen.getByRole("slider");
  fireEvent.change(slider, { target: { value: "300" } });
  expect(slider.getAttribute("aria-valuetext")).toBe("Water, 300 degrees");
  fireEvent.click(screen.getByRole("button", { name: "Move clockwise" }));
  fireEvent.click(screen.getByRole("button", { name: "Save position" }));

  await waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(fetch.mock.lastCall![0]).toBe("/api/my/perfumes/1/details");
  expect(saved()).toEqual({ angle_override: 305 });
  expect(screen.queryByRole("slider")).toBeNull();

  fireEvent.click(move());
  fireEvent.click(screen.getByRole("button", { name: "Use the default spot" }));
  await waitFor(() => expect(screen.queryByRole("slider")).toBeNull());
  expect(saved()).toEqual({ angle_override: null });
});
