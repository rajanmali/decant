import { expect, test } from "@playwright/test";
import { expectAccessible, title } from "./helpers";

test("search and read about a perfume", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("perfumes");
  await expectAccessible(page);

  const search = page.getByRole("searchbox", { name: "Search by perfume or house" });
  await search.fill("aventus");
  await search.press("Enter");
  await expect(page).toHaveURL(/q=aventus/);
  await page.getByRole("link", { name: /^Aventus Creed/ }).click();
  await expect(title(page, "Aventus")).toBeVisible();
  await expectAccessible(page);
});

test("the list follows what you type, and the box keeps its focus", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("perfumes"); // the page has settled
  const search = page.getByRole("searchbox", { name: "Search by perfume or house" });
  await search.click();
  await search.pressSequentially("aventus", { delay: 60 });

  await expect(page).toHaveURL(/q=aventus/);
  await expect(page.getByRole("link", { name: /^Aventus Creed/ })).toBeVisible();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("aventus");
});

test("search with no matches", async ({ page }) => {
  await page.goto("/?q=zzzzzzzz");
  await expect(page.getByRole("status")).toContainText("No perfumes match");
  await expectAccessible(page);
});

test("a search with a control character is cleaned, not treated as an outage", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/?q=%00");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("status")).toContainText("perfumes");

  await page.goto("/?q=san%00tal");
  await expect(page).toHaveURL(/q=santal$/);
  await expect(page.getByRole("searchbox", { name: "Search by perfume or house" })).toHaveValue(
    "santal",
  );
  await expect(page.getByRole("status")).toBeVisible();
  await expect(page.getByText("Something went wrong")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a perfume that does not exist", async ({ page }) => {
  await page.goto("/perfumes/999999999");
  await expect(title(page, "Perfume not found")).toBeVisible();
  await expectAccessible(page);
});

test("sign-in pages and their error messages", async ({ page }) => {
  await page.goto("/sign-in?error=google");
  await expect(page.getByRole("alert").filter({ hasText: "Google" })).toBeVisible();
  await expectAccessible(page);

  // The failure is faked, so that running this often does not use up the limit on links.
  await page.route("**/api/auth/email", (route) => route.fulfill({ status: 502 }));
  await page.getByRole("textbox", { name: "Email address" }).fill("someone@example.com");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "could not be sent" })).toBeVisible();
  await expectAccessible(page);

  await page.goto("/sign-in/verify");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "incomplete" })).toBeVisible();
  await expectAccessible(page);
});

const SIGNED_OUT = [
  ["/add", "Sign in to add a perfume"],
  ["/collection", "Sign in to see your collection"],
  ["/wears", "Sign in to see your wear log"],
  ["/profile", "Sign in to see your scent wheel"],
  ["/privacy", "you can delete your account from your profile page"],
  ["/someone", "to see your profile"],
  ["/someone/collection", "Sign in to see your collection"],
  ["/someone/wear-log", "Sign in to see your wear log"],
  ["/someone/wheel", "Sign in to see your scent wheel"],
  ["/someone/settings", "Sign in to see your settings"],
  ["/demo", "Start the demo"],
];

for (const [path, text] of SIGNED_OUT) {
  test(`${path} signed out`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("main").getByText(text)).toBeVisible();
    await expectAccessible(page);
  });
}

test("an address that matches no page", async ({ page }) => {
  await page.goto("/a/b/c/d");
  await expect(title(page, "Page not found")).toBeVisible();
  await expect(page.getByRole("link", { name: "Search the catalogue" })).toBeVisible();
  await expectAccessible(page);
});

test("addresses that cannot be pages answer 404", async ({ page }) => {
  for (const path of ["/sitemap.xml", "/.env", "/perfumes/abc", "/perfumes/0", "/perfumes/1.5"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(title(page, "Page not found")).toBeVisible();
  }
});

test("a perfume the API does not know answers 404", async ({ page }) => {
  const response = await page.goto("/perfumes/999999999");
  expect(response?.status()).toBe(404);
  await expect(title(page, "Page not found")).toBeVisible();
  await expectAccessible(page);
});

test("real pages still answer 200", async ({ page }) => {
  for (const path of [
    "/",
    "/privacy",
    "/demo",
    "/perfumes/1",
    "/robots.txt",
    "/icons/icon-192.png",
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
  }
});
