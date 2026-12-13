import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { WheelItem } from "@/lib/api";
import { FAMILY_GROUPS } from "@/lib/families";
import { placeLabels, wrap } from "@/lib/wheel";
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
