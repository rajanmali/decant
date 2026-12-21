import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { loadPage } from "@/lib/navigate";
import UsernameForm from "./UsernameForm";

vi.mock("@/lib/navigate", () => ({ loadPage: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function respondWith(status: number, body: unknown = null) {
  const fetch = vi.fn().mockResolvedValue(Response.json(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function rename(to: string) {
  render(<UsernameForm username="rajan" readOnly={false} />);
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: to } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
}

test("saves the new name, then reloads on the profile at its new address", async () => {
  const fetch = respondWith(200, { username: "rajan-m" });
  rename("Rajan-M");

  await vi.waitFor(() => expect(loadPage).toHaveBeenCalledWith("/rajan-m"));
  expect(fetch).toHaveBeenCalledWith(
    "/api/my/account",
    expect.objectContaining({ method: "PATCH", body: JSON.stringify({ username: "Rajan-M" }) }),
  );
});

test("save stays off until the name has changed", () => {
  render(<UsernameForm username="rajan" readOnly={false} />);
  const save = screen.getByRole("button", { name: "Save" }) as HTMLButtonElement;
  expect(save.disabled).toBe(true);

  fireEvent.change(screen.getByLabelText("Username"), { target: { value: "Rajan" } });
  expect(save.disabled).toBe(true); // the same name, once lower-cased

  fireEvent.change(screen.getByLabelText("Username"), { target: { value: "rajan-m" } });
  expect(save.disabled).toBe(false);
});

test("says when the name is taken", async () => {
  respondWith(409, { detail: "That username is taken" });
  rename("sam");

  expect((await screen.findByRole("alert")).textContent).toBe(
    "That username is taken. Try another.",
  );
  expect(loadPage).not.toHaveBeenCalled();
});

test("shows the server's reason for a name the site uses, or the rule for a bad one", async () => {
  respondWith(422, { detail: "That name is used by the site" });
  rename("wheel");
  expect((await screen.findByRole("alert")).textContent).toBe(
    "That name is used by the site. Try another.",
  );

  cleanup();
  respondWith(422, { detail: [{ msg: "bad" }] });
  rename("abc");
  expect((await screen.findByRole("alert")).textContent).toContain("3 to 30 letters");
});

test("the demo's name is shown but cannot be changed", () => {
  render(<UsernameForm username="demo" readOnly />);

  expect((screen.getByLabelText("Username") as HTMLInputElement).readOnly).toBe(true);
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  expect(screen.getByText("The demo account cannot be renamed.")).toBeTruthy();
});
