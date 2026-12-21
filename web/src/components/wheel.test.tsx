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

// jsdom's pointer events carry no coordinates, so send mouse events under the pointer names.
function pointer(target: Element, type: string, init: MouseEventInit) {
  fireEvent(target, new MouseEvent(type, { bubbles: true, ...init }));
}

function labelPositions(container: HTMLElement) {
  return [...container.querySelectorAll("[data-testid=wheel] text")].map((text) => [
    text.textContent,
    text.getAttribute("y"),
  ]);
}

test("placing uses the one wheel, and the other names and the picture stay put", () => {
  const items = [item(1, { angle: 40 }), item(2, { angle: 120 }), item(3, { angle: 250 })];
  const { container } = render(<ScentWheel families={families} items={items} />);
  const before = labelPositions(container);
  const heightBefore = container.querySelector("[data-testid=wheel]")?.getAttribute("viewBox");

  fireEvent.click(screen.getByRole("button", { name: "Move Perfume 2 on the wheel" }));
  fireEvent.change(screen.getByRole("slider"), { target: { value: "200" } });
  fireEvent.change(screen.getByRole("slider"), { target: { value: "10" } });

  // One wheel only, with the dot being placed on it.
  expect(container.querySelectorAll("svg[data-testid=wheel]")).toHaveLength(1);
  expect(screen.queryByTestId("placing-wheel")).toBeNull();
  expect(screen.getByTestId("placing-dot")).toBeTruthy();
  // The names of the others have not moved, nor has the picture's size.
  expect(labelPositions(container)).toEqual(before.filter(([name]) => name !== "Perfume 2"));
  expect(container.querySelector("[data-testid=wheel]")?.getAttribute("viewBox")).toBe(
    heightBefore,
  );
});

test("tapping or dragging on the wheel moves the dot being placed", () => {
  const { container } = render(<ScentWheel families={families} items={[item(1)]} />);
  fireEvent.click(screen.getByRole("button", { name: "Move Perfume 1 on the wheel" }));
  const wheel = container.querySelector("[data-testid=wheel]") as SVGSVGElement;
  const [, , width, height] = wheel.getAttribute("viewBox")!.split(" ").map(Number);
  // The picture drawn at its own size, so a client pixel is one unit of the picture.
  wheel.getBoundingClientRect = () => ({ left: 0, top: 0, width, height }) as DOMRect;

  // Right of the middle of the ring: 90 degrees, the "Soft Amber" family.
  pointer(wheel, "pointerdown", { clientX: width / 2 + 60, clientY: height / 2 });
  expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Soft Amber, 90 degrees");

  // Dragging straight down is 180 degrees.
  pointer(wheel, "pointermove", { clientX: width / 2, clientY: height / 2 + 60, buttons: 1 });
  expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe(
    "Mossy Woods, 180 degrees",
  );
});

test("the wheel ignores taps when nothing is being placed", () => {
  const { container } = render(<ScentWheel families={families} items={[item(1)]} />);
  const wheel = container.querySelector("[data-testid=wheel]") as SVGSVGElement;

  pointer(wheel, "pointerdown", { clientX: 100, clientY: 100 });

  expect(screen.queryByRole("slider")).toBeNull();
  expect(screen.queryByTestId("placing-dot")).toBeNull();
});

test("cancelling goes back to the Move button, and no other button is lost", () => {
  render(<ScentWheel families={families} items={[item(1), item(2)]} />);

  fireEvent.click(screen.getByRole("button", { name: "Move Perfume 1 on the wheel" }));
  expect(screen.getByText("Placing it on the wheel above")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Move Perfume 2 on the wheel" })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("slider")).toBeNull();
  expect(screen.getByRole("button", { name: "Move Perfume 1 on the wheel" })).toBeTruthy();
});
