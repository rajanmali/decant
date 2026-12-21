import { expect, type Page, test } from "@playwright/test";
import { expectAccessible, signIn, title } from "./helpers";

async function openFromMenu(page: Page, item: "Profile" | "Settings") {
  await page.getByRole("button", { name: /@example\.com$/ }).click();
  await page.getByRole("link", { name: item }).click();
}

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

test("your pages live under your username, and the profile can rename it", async ({ page }) => {
  await signIn(page);

  // The old address leads to the new one.
  await page.goto("/collection");
  await expect(page).toHaveURL(/\/e2e-[^/]+\/collection$/);
  const first = new URL(page.url()).pathname.split("/")[1];

  await openFromMenu(page, "Profile");
  await expect(title(page, "Your profile")).toBeVisible();
  // Deleting and signing out live on the settings page, not here.
  await expect(page.getByRole("button", { name: "Delete my account" })).toHaveCount(0);

  // The menu opens from the name, and Escape closes it.
  const menu = page.getByRole("button", { name: /@example\.com$/ });
  await menu.click();
  await expect(page.getByRole("link", { name: "Profile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Profile" })).toBeHidden();
  await expect(menu).toBeFocused();
  // Open again for the accessibility scan (which briefly hides the bottom bar, so it may close).
  await menu.click();
  await expect(page.getByRole("link", { name: "Profile" })).toBeVisible();
  await expectAccessible(page);
  await expect(page.getByRole("main").getByRole("link", { name: /^Wear log/ })).toHaveAttribute(
    "href",
    `/${first}/wear-log`,
  );
  await expectAccessible(page);

  // Someone else's address is not found, as if nobody had the name.
  await page.goto("/somebody-else/collection");
  await expect(page.getByText("This page could not be found")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Test Scent" })).toHaveCount(0);

  await page.goto(`/${first}`);
  const name = `rename-${Date.now()}`;
  await page.getByRole("textbox", { name: "Username" }).fill("wheel");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("used by the site");
  await page.getByRole("textbox", { name: "Username" }).fill(name);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(`/${name}`);
  await page
    .getByRole("link", { name: /^Collection/ })
    .first()
    .click();
  await expect(page).toHaveURL(`/${name}/collection`);
  await expectAccessible(page);

  // The old name is no longer yours.
  await page.goto(`/${first}/collection`);
  await expect(page.getByText("This page could not be found")).toBeVisible();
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

  // Where it stands for you is on the page; the controls are in the sheet.
  await expect(page.getByText("Not on your lists yet")).toBeVisible();
  await page.getByRole("button", { name: "Log or collect" }).click();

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

  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Owned · Decant · 4 out of 5")).toBeVisible();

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
  const row = page.getByRole("listitem").filter({ hasText: "Test Scent" });
  const before = (await row.boundingBox())?.height;
  await page.getByRole("button", { name: /^Remove Test Scent/ }).click();
  await expect(page.getByRole("button", { name: "Yes, remove it" })).toBeVisible();
  // Asking must not change the row's height, or everything below it jumps.
  expect((await row.boundingBox())?.height).toBe(before);
  await expectAccessible(page);

  await page.goto("/profile");
  // With motion off the page jumps to the wheel at once, so the click below lands on it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Move Test Scent on the wheel" }).click();
  const slider = page.getByRole("slider", { name: "Position around the wheel" });
  await expect(slider).toBeVisible();
  // One wheel, brought into view, and a tap on its ring moves the dot and the slider.
  await expect(page.getByTestId("wheel")).toHaveCount(1);
  await expect(page.getByTestId("wheel")).toBeInViewport();
  const startValue = await slider.inputValue();
  const box = (await page.getByTestId("wheel").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2 + 90, box.y + box.height / 2);
  await expect(slider).not.toHaveValue(startValue);
  await expect(slider).toHaveValue("90");
  await expectAccessible(page);

  await openFromMenu(page, "Settings");
  await expect(title(page, "Settings")).toBeVisible();
  await expectAccessible(page);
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
