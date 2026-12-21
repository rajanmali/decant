import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import AccountMenu from "./AccountMenu";

const path = { value: "/rajan/collection" };
vi.mock("next/navigation", () => ({ usePathname: () => path.value }));
vi.mock("@/lib/navigate", () => ({ loadPage: vi.fn() }));

afterEach(() => {
  cleanup();
  path.value = "/rajan/collection";
});

const open = () => {
  render(
    <>
      <AccountMenu name="Rajan M" username="rajan" />
      <p>elsewhere</p>
    </>,
  );
  const button = screen.getByRole("button", { name: "Rajan M" });
  fireEvent.click(button);
  return button;
};

test("is closed until you press your name", () => {
  render(<AccountMenu name="Rajan M" username="rajan" />);
  const button = screen.getByRole("button", { name: "Rajan M" });

  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("link", { name: "Profile" })).toBeNull();
});

test("opens with your pages, your profile and sign out", () => {
  const button = open();

  expect(button.getAttribute("aria-expanded")).toBe("true");
  const links = screen
    .getAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);
  expect(links).toEqual([
    ["Collection", "/rajan/collection"],
    ["Wear log", "/rajan/wear-log"],
    ["Wheel", "/rajan/wheel"],
    ["Profile", "/rajan"],
  ]);
  expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
  expect(button.getAttribute("aria-controls")).toBe(
    screen.getByRole("link", { name: "Profile" }).closest("div")?.id,
  );
});

test("Escape closes it and gives focus back to the button", () => {
  const button = open();
  screen.getByRole("link", { name: "Profile" }).focus();

  fireEvent.keyDown(screen.getByRole("link", { name: "Profile" }), { key: "Escape" });

  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(button);
});

test("a press outside closes it, and a press inside does not", () => {
  const button = open();

  fireEvent.pointerDown(screen.getByRole("link", { name: "Profile" }));
  expect(button.getAttribute("aria-expanded")).toBe("true");

  fireEvent.pointerDown(screen.getByText("elsewhere"));
  expect(button.getAttribute("aria-expanded")).toBe("false");
});

test("pressing the name again closes it", () => {
  const button = open();

  fireEvent.click(button);

  expect(button.getAttribute("aria-expanded")).toBe("false");
});

test("going to another page closes it", () => {
  const { rerender } = render(<AccountMenu name="Rajan M" username="rajan" />);
  const button = screen.getByRole("button", { name: "Rajan M" });
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");

  path.value = "/rajan/wheel";
  rerender(<AccountMenu name="Rajan M" username="rajan" />);

  expect(button.getAttribute("aria-expanded")).toBe("false");
});
