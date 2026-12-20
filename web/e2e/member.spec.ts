import { expect, test } from "@playwright/test";
import { expectAccessible, signIn, title } from "./helpers";

test("an empty account", async ({ page }) => {
  await signIn(page);

  await page.goto("/collection");
  await expect(page.getByRole("status")).toContainText("Nothing on this list yet");
  await expectAccessible(page);

  await page.goto("/wears");
  await expect(page.getByRole("status")).toContainText("Nothing logged yet");
  await expectAccessible(page);

  await page.goto("/profile");
  await expect(page.getByRole("status")).toContainText("Nothing to place");
  await expectAccessible(page);
});

test("add a perfume, collect it, wear it, place it and delete the account", async ({ page }) => {
  await signIn(page);

  await page.goto("/add");
  await page.getByText("More details (optional)").click();
  await expectAccessible(page);
  await page.getByRole("textbox", { name: "Name" }).fill("Test Scent");
  await page.getByRole("textbox", { name: "House" }).fill("Test House");
  await page.getByRole("combobox", { name: "Scent family" }).selectOption("Woods");
  await page.getByRole("textbox", { name: "Top notes" }).fill("bergamot, pepper");
  await page.getByRole("button", { name: "Add perfume" }).click();
  await expect(title(page, "Test Scent")).toBeVisible();
  await expectAccessible(page);
  const perfumePage = page.url();

  // Fill in everything about it, so the pressed and saved states are scanned too. A tap made
  // while the last one is still saving is ignored, so wait for each to show as pressed.
  for (const name of ["Owned", "Decant", "4 out of 5"]) {
    const choice = page.getByRole("button", { name });
    await choice.click();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("textbox", { name: "Your note" }).fill("Smells of tests.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Note saved")).toBeVisible();
  await page.getByRole("button", { name: "Wore today" }).click();
  await expect(page.getByText("Logged for today")).toBeVisible();
  await page.getByRole("button", { name: "Another day, or add detail" }).click();
  await expect(page.getByRole("textbox", { name: "Note about the day" })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Keep it" }).click();

  await page.goto(`${perfumePage}/edit`);
  await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Test Scent");
  await expectAccessible(page);

  await page.goto("/collection");
  await expect(page.getByRole("heading", { name: "Test Scent" })).toBeVisible();
  await expectAccessible(page);

  await page.goto("/wears");
  await page.getByRole("button", { name: /^Remove Test Scent/ }).click();
  await expectAccessible(page);

  await page.goto("/profile");
  await page.getByRole("button", { name: "Move Test Scent on the wheel" }).click();
  await expect(page.getByRole("slider", { name: "Position around the wheel" })).toBeVisible();
  await expectAccessible(page);

  await page.goto("/privacy");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expectAccessible(page);
  const hold = page.getByRole("button", { name: "Hold to delete everything" });
  await hold.click(); // a quick click does not delete
  await expect(
    page.getByRole("status").filter({ hasText: "Press and hold the button" }),
  ).toBeVisible();
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(1500);
  await page.mouse.up();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
});
