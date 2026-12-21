import { expect, test } from "@playwright/test";
import { expectAccessible, title } from "./helpers";

test("look round the demo", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(title(page, "Your scent wheel")).toBeVisible();
  await expect(page.getByTestId("wheel")).toBeVisible();
  await expectAccessible(page);

  // Every list at once is the fullest the wheel gets.
  for (const list of ["Wishlist", "Liked", "Tried"]) {
    await page.getByRole("button", { name: new RegExp(`^${list}`) }).click();
  }
  await expectAccessible(page);

  await page.goto("/collection");
  await expect(page.getByRole("heading", { name: "Aventus" })).toBeVisible();
  await expectAccessible(page);

  await page.goto("/wears");
  await expect(page.getByRole("link", { name: "Santal 33" }).first()).toBeVisible();
  await expectAccessible(page);

  // A perfume with saved choices and every control switched off.
  await page.getByRole("link", { name: "Santal 33" }).first().click();
  await page.getByRole("button", { name: "Log or collect" }).click();
  await expect(page.getByRole("button", { name: "Wore today" })).toBeDisabled();
  await expect(page.getByText("The demo cannot be changed.")).toBeVisible();
  // Escape closes the sheet and focus goes back to the button that opened it.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Done" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Log or collect" })).toBeFocused();
  await page.getByRole("button", { name: "Log or collect" }).click();
  await expectAccessible(page);
});
