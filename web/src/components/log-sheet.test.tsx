import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import LogSheet from "./LogSheet";

// jsdom has no modal dialogs, so give it just enough of one to open, close and report it.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(cleanup);

const sheet = (readOnly = false) =>
  render(
    <LogSheet summary="Owned · Decant · 4 out of 5" readOnly={readOnly}>
      <button type="button">Wore today</button>
    </LogSheet>,
  );

const dialog = () => document.querySelector("dialog") as HTMLDialogElement;

test("says where the perfume stands for you, and keeps the controls out of the way", () => {
  sheet();

  expect(screen.getByText("Owned · Decant · 4 out of 5")).toBeTruthy();
  expect(dialog().hasAttribute("open")).toBe(false);
});

test("the line under the name and the floating pill both open the sheet", () => {
  sheet();

  fireEvent.click(screen.getByRole("button", { name: /Your collection and wear log/ }));
  expect(dialog().hasAttribute("open")).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(dialog().hasAttribute("open")).toBe(false);

  const pill = screen.getByRole("button", { name: "Log or collect" });
  fireEvent.click(pill);
  expect(dialog().hasAttribute("open")).toBe(true);
  expect(pill.getAttribute("aria-expanded")).toBe("true");
  expect(pill.getAttribute("aria-haspopup")).toBe("dialog");
});

test("pressing the dimmed area closes it, but pressing inside does not", () => {
  sheet();
  fireEvent.click(screen.getByRole("button", { name: "Log or collect" }));

  fireEvent.click(screen.getByRole("button", { name: "Wore today", hidden: true }));
  expect(dialog().hasAttribute("open")).toBe(true);

  fireEvent.click(dialog()); // the dialog element itself is the backdrop press
  expect(dialog().hasAttribute("open")).toBe(false);
  expect(screen.getByRole("button", { name: "Log or collect" }).getAttribute("aria-expanded")).toBe(
    "false",
  );
});

test("the demo is told it cannot be changed", () => {
  sheet(true);

  expect(screen.getByText("The demo cannot be changed.", { exact: true })).toBeTruthy();
});

test("the pill sits above the bottom bars, wherever they are", () => {
  const observers: ((entries: unknown[]) => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: (entries: unknown[]) => void) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    },
  );
  const bars = document.createElement("div");
  bars.setAttribute("data-bottom-bars", "");
  bars.getBoundingClientRect = () => ({ height: 96 }) as DOMRect;
  document.body.append(bars);

  sheet();
  observers.forEach((callback) => callback([]));

  const pill = screen.getByRole("button", { name: "Log or collect" });
  return vi
    .waitFor(() => expect(pill.style.bottom).toBe("112px"))
    .finally(() => {
      bars.remove();
      vi.unstubAllGlobals();
    });
});
