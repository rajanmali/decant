import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import OwnerOnly from "./OwnerOnly";
import ToMine from "./ToMine";

const redirect = vi.fn();
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (path: string) => redirect(path),
}));

const user = { value: null as null | { username: string } };
vi.mock("@/lib/api", () => ({ currentUser: async () => user.value }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  user.value = null;
});

const params = (username: string) => Promise.resolve({ username });

test("your own address shows the page", async () => {
  user.value = { username: "rajan" };
  render(await OwnerOnly({ params: params("rajan"), children: <p>mine</p> }));

  expect(screen.getByText("mine")).toBeTruthy();
});

test("someone else's address is not found, as if nobody had the name", async () => {
  user.value = { username: "rajan" };

  await expect(OwnerOnly({ params: params("sam"), children: <p>theirs</p> })).rejects.toThrow(
    "NOT_FOUND",
  );
});

test("signed out, the page is left to show its own sign-in prompt", async () => {
  render(await OwnerOnly({ params: params("sam"), children: <p>please sign in</p> }));

  expect(screen.getByText("please sign in")).toBeTruthy();
});

test("the old addresses send you to the same page under your name", async () => {
  user.value = { username: "rajan" };
  await ToMine({ page: "wear-log", wanted: "wear log" });

  expect(redirect).toHaveBeenCalledWith("/rajan/wear-log");
});

test("the old addresses ask visitors to sign in", async () => {
  render(await ToMine({ page: "wheel", wanted: "scent wheel" }));

  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/sign-in");
  expect(screen.getByText(/to see your scent wheel/)).toBeTruthy();
  expect(redirect).not.toHaveBeenCalled();
});
