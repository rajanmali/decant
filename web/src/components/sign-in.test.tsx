import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { loadPage } from "@/lib/navigate";
import AccountNav from "./AccountNav";
import EmailSignIn from "./EmailSignIn";
import NavLinks from "./NavLinks";
import SignOutButton from "./SignOutButton";
import VerifyLink from "./VerifyLink";

const session = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => session.value && { value: session.value } }),
}));
vi.mock("@/lib/navigate", () => ({ loadPage: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/person/collection" }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  session.value = undefined;
  window.location.hash = "";
});

function respondWith(status: number, body: unknown = null) {
  const text = body === null ? null : JSON.stringify(body);
  const fetch = vi.fn().mockResolvedValue(new Response(text, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function askForLink() {
  render(<EmailSignIn />);
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "person@example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Email me a sign-in link" }));
}

test("says where the link went", async () => {
  const fetch = respondWith(202);
  askForLink();

  expect((await screen.findByRole("status")).textContent).toContain("person@example.com");
  expect(fetch.mock.calls[0][1].body).toBe('{"email":"person@example.com"}');
});

test.each([
  [429, "Too many links"],
  [502, "could not be sent"],
])("explains a %i", async (status, message) => {
  respondWith(status);
  askForLink();

  expect((await screen.findByRole("alert")).textContent).toContain(message);
});

test("sends the token from the address when the button is pressed", async () => {
  const fetch = respondWith(200, {});
  window.location.hash = "#token=abc123";
  render(<VerifyLink />);
  expect(fetch).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  await vi.waitFor(() => expect(loadPage).toHaveBeenCalledWith("/collection"));
  expect(screen.getByRole("status").textContent).toContain("You are signed in");
  expect(fetch.mock.calls[0][1].body).toBe('{"token":"abc123"}');
});

test("offers a new link when this one is used up", async () => {
  respondWith(400);
  window.location.hash = "#token=old";
  render(<VerifyLink />);
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect((await screen.findByRole("alert")).textContent).toContain("expired or been used");
  expect(screen.getByRole("link", { name: "Get a new link" })).toBeTruthy();
});

test("signs out", async () => {
  respondWith(204);
  render(<SignOutButton />);
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

  await vi.waitFor(() => expect(loadPage).toHaveBeenCalledWith("/"));
});

test("the header offers sign in, without asking the API, when there is no cookie", async () => {
  const fetch = respondWith(200);
  render(await AccountNav());

  expect(screen.getByRole("link", { name: "Sign in" })).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});

test("the header shows who is signed in", async () => {
  session.value = "secret";
  respondWith(200, {
    email: "person@example.com",
    username: "person",
    display_name: null,
    is_demo: false,
  });
  render(await AccountNav());

  const you = screen.getByRole("link", { name: "person@example.com" });
  expect(you.getAttribute("href")).toBe("/person");
  expect(screen.getByRole("link", { name: "Wear log" }).getAttribute("href")).toBe(
    "/person/wear-log",
  );
  expect(screen.getByRole("link", { name: "Collection" }).getAttribute("aria-current")).toBe(
    "page",
  );
  expect(screen.getByRole("link", { name: "Wheel" }).getAttribute("aria-current")).toBeNull();
});

test("the phone's tab bar marks the page you are on", () => {
  render(<NavLinks variant="tabs" username="person" />);

  const links = screen.getAllByRole("link").map((link) => link.textContent);
  expect(links).toEqual(["Search", "Collection", "Wear log", "Wheel"]);
  expect(screen.getByRole("link", { name: "Collection" }).getAttribute("aria-current")).toBe(
    "page",
  );
});
