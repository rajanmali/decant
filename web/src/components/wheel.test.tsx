import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { WheelItem } from "@/lib/api";
import { FAMILY_GROUPS } from "@/lib/families";
import { placeLabels, SHADES, shadeAt, wrap } from "@/lib/wheel";
import ScentWheel from "./ScentWheel";

afterEach(cleanup);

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

test("blends from one family's shade into the next, all the way round", () => {
  const segment = 360 / 14;

  expect(shadeAt(0.5 * segment, families)).toBe(SHADES.Floral); // the middle of a segment
  expect(shadeAt(9.5 * segment, families)).toBe(SHADES.Aromatic);
  // Halfway between Fruity, the last, and Floral, the first.
  expect(shadeAt(0, families)).toBe("#f2afad");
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
