import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Loader from "./Loader";

afterEach(cleanup);

test("announces what is loading, and hides the drawing from screen readers", () => {
  const { container } = render(<Loader label="Loading your wheel" />);

  expect(screen.getByRole("status").textContent).toBe("Loading your wheel…");
  expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
});

test("says just Loading by default", () => {
  render(<Loader />);

  expect(screen.getByRole("status").textContent).toBe("Loading…");
});

test("the small one keeps its words for screen readers only, so it fits in a line of text", () => {
  render(<Loader size="small" label="Checking" />);

  expect(screen.getByText("Checking…").className).toContain("sr-only");
});

test("draws the 14 families as a looping ring", () => {
  const { container } = render(<Loader />);

  expect(container.querySelector(".ring-loop")?.querySelectorAll("path")).toHaveLength(14);
});
