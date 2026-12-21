import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import ListTabs from "./ListTabs";

vi.mock("next/navigation", () => ({ usePathname: () => "/rajan/collection" }));

afterEach(cleanup);

const counts = { owned: 11, wishlist: 3, liked: 5, tried: 0 };

test("the tabs are plain links, and the chosen one is marked", () => {
  render(<ListTabs active="liked" counts={counts} />);

  const liked = screen.getByRole("link", { name: "Liked 5" });
  expect(liked.getAttribute("href")).toBe("/rajan/collection?list=liked");
  expect(liked.getAttribute("aria-current")).toBe("page");
  expect(screen.getByRole("link", { name: "Owned 11" }).getAttribute("aria-current")).toBeNull();
});

test("the gliding bar is only for show, so it is hidden from screen readers", () => {
  const { container } = render(<ListTabs active="owned" counts={counts} />);

  const bar = container.querySelector("nav > span");
  expect(bar?.getAttribute("aria-hidden")).toBe("true");
});
