import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ListSkeleton, PerfumeSkeleton, ResultsSkeleton } from "./Skeleton";

afterEach(cleanup);

test("search results announce one search, not one per row", () => {
  const { container } = render(<ResultsSkeleton rows={6} />);

  expect(screen.getAllByRole("status")).toHaveLength(1);
  expect(screen.getByRole("status").textContent).toBe("Searching…");
  expect(container.querySelectorAll("li")).toHaveLength(6);
  expect(container.querySelectorAll("li [aria-hidden=true]").length).toBeGreaterThan(6);
});

test("the list skeleton can show the four tabs", () => {
  const { container } = render(<ListSkeleton tabs rows={3} />);

  expect(container.querySelectorAll(".skeleton").length).toBeGreaterThanOrEqual(4 + 3 * 2);
  expect(screen.getByRole("status").getAttribute("aria-busy")).toBe("true");
});

test("the perfume skeleton says what is loading", () => {
  render(<PerfumeSkeleton />);

  expect(screen.getByRole("status").textContent).toBe("Loading this perfume…");
});
