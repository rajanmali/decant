import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Gaps from "./Gaps";

afterEach(cleanup);

const seasons = [
  { name: "spring", count: 2 },
  { name: "summer", count: 0 },
  { name: "autumn", count: 1 },
  { name: "winter", count: 0 },
];
const occasions = [
  { name: "work", count: 1 },
  { name: "weekends", count: 0 },
  { name: "evenings", count: 0 },
  { name: "special", count: 3 },
];

test("names the seasons and occasions with nothing for them", () => {
  render(<Gaps owned={3} seasons={seasons} occasions={occasions} />);

  expect(screen.getByText("Nothing for summer, winter.")).toBeTruthy();
  expect(screen.getByText("Nothing for weekends, evenings.")).toBeTruthy();
});

test("asks you to own something first when there is nothing to measure", () => {
  render(<Gaps owned={0} seasons={seasons} occasions={occasions} />);

  expect(screen.getByText(/Add perfumes to Owned/)).toBeTruthy();
  expect(screen.queryByText(/Nothing for/)).toBeNull();
});
