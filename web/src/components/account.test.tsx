import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { loadPage } from "@/lib/navigate";
import DeleteAccount from "./DeleteAccount";

vi.mock("@/lib/navigate", () => ({ loadPage: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function respondWith(status: number) {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

// Holds the button for a second and a half, which is longer than the button needs.
async function hold() {
  vi.useFakeTimers();
  fireEvent.pointerDown(screen.getByRole("button", { name: "Hold to delete everything" }));
  await vi.advanceTimersByTimeAsync(1500);
  vi.useRealTimers();
}

test("asks first, then deletes and leaves for the front page", async () => {
  const fetch = respondWith(204);
  render(<DeleteAccount />);

  click("Delete my account");
  expect(fetch).not.toHaveBeenCalled();
  await hold();

  await vi.waitFor(() => expect(loadPage).toHaveBeenCalledWith("/"));
  expect(fetch).toHaveBeenCalledWith("/api/my/account", { method: "DELETE" });
});

test("can be backed out of", () => {
  const fetch = respondWith(204);
  render(<DeleteAccount />);

  click("Delete my account");
  click("Keep my account");

  screen.getByRole("button", { name: "Delete my account" });
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  [401, "signed out"],
  [500, "Deleting failed"],
])("explains a %i and stays", async (status, message) => {
  respondWith(status);
  render(<DeleteAccount />);

  click("Delete my account");
  await hold();

  expect((await screen.findByRole("alert")).textContent).toContain(message);
  expect(loadPage).not.toHaveBeenCalled();
});
