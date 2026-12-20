import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import HoldButton from "./HoldButton";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup() {
  const onConfirm = vi.fn();
  render(<HoldButton onConfirm={onConfirm}>Hold to delete</HoldButton>);
  return { onConfirm, button: screen.getByRole("button", { name: "Hold to delete" }) };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test("acts once held for long enough", async () => {
  const { onConfirm, button } = setup();

  fireEvent.pointerDown(button);
  await wait(1100);
  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toBe("Keep holding…");
  await wait(200);

  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test("letting go early does nothing, and says why", async () => {
  const { onConfirm, button } = setup();

  fireEvent.pointerDown(button);
  await wait(500);
  fireEvent.pointerUp(button);
  await wait(2000);

  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toBe("Press and hold the button to confirm.");
});

test("sliding off the button cancels it", async () => {
  const { onConfirm, button } = setup();

  fireEvent.pointerDown(button);
  await wait(500);
  fireEvent.pointerLeave(button);
  await wait(2000);

  expect(onConfirm).not.toHaveBeenCalled();
});

test("works from the keyboard by holding Enter or Space, and stops when released", async () => {
  const { onConfirm, button } = setup();

  fireEvent.keyDown(button, { key: "Enter" });
  fireEvent.keyDown(button, { key: "Enter", repeat: true });
  await wait(1300);
  expect(onConfirm).toHaveBeenCalledTimes(1);

  fireEvent.keyDown(button, { key: " " });
  await wait(300);
  fireEvent.keyUp(button, { key: " " });
  await wait(2000);
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test("a quick mouse or touch click does not act", async () => {
  const { onConfirm, button } = setup();

  fireEvent.click(button, { detail: 1 });

  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toContain("Press and hold");
});

test("a screen reader's activate, which cannot hold, does act", () => {
  const { onConfirm, button } = setup();

  fireEvent.click(button, { detail: 0 });

  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test("does nothing while disabled", async () => {
  const onConfirm = vi.fn();
  render(
    <HoldButton onConfirm={onConfirm} disabled>
      Hold to delete
    </HoldButton>,
  );

  fireEvent.pointerDown(screen.getByRole("button", { name: "Hold to delete" }));
  await wait(2000);

  expect(onConfirm).not.toHaveBeenCalled();
});
