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
      <AccountMenu variant="header" name="Rajan M" username="rajan" />
      <p>elsewhere</p>
    </>,
  );
  const button = screen.getByRole("button", { name: "Rajan M" });
  fireEvent.click(button);
  return button;
};

test("is closed until you press your name", () => {
  render(<AccountMenu variant="header" name="Rajan M" username="rajan" />);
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
    ["Settings", "/rajan/settings"],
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
  const { rerender } = render(<AccountMenu variant="header" name="Rajan M" username="rajan" />);
  const button = screen.getByRole("button", { name: "Rajan M" });
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");

  path.value = "/rajan/wheel";
  rerender(<AccountMenu variant="header" name="Rajan M" username="rajan" />);

  expect(button.getAttribute("aria-expanded")).toBe("false");
});

test("in the phone's bar it opens upwards and marks you when you are on your pages", () => {
  render(<AccountMenu variant="tab" name="Rajan M" username="rajan" />);
  const button = screen.getByRole("button", { name: "Rajan M" });
  expect(button.className).toContain("text-foreground"); // /rajan/collection is one of your pages

  fireEvent.click(button);

  const panel = screen.getByRole("link", { name: "Profile" }).closest("div") as HTMLElement;
  expect(panel.className).toContain("bottom-full");
  expect(panel.style.transformOrigin).toBe("bottom right");
});

test("elsewhere, the account tab is not marked", () => {
  path.value = "/perfumes/4";
  render(<AccountMenu variant="tab" name="Rajan M" username="rajan" />);

  expect(screen.getByRole("button", { name: "Rajan M" }).className).toContain("text-muted");
});
