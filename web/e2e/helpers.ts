import { createHash, randomBytes, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { Client } from "pg";
import { DATABASE_URL } from "./env";

// WCAG 2.2 up to level AA, plus axe's own advice on things like landmarks and headings.
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Only the parts needed to fix a problem, so a failure is readable.
const summary = (violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"]) =>
  violations.map(({ id, help, nodes }) => ({
    rule: id,
    help,
    on: nodes.map((node) => node.target.join(" ")),
  }));

// Scan what is on screen now. Wait for it to have loaded before calling this.
// The tab bar and demo notice stay put over the bottom of the screen. Whatever sits beneath
// them when the page loads is only part visible until you scroll, and axe counts a part
// visible link as a target that is too small. So the page is scanned with the bars hidden, and
// then the bars are scanned on their own.
export async function expectAccessible(page: Page) {
  // After a click to another page, its title can arrive just after its content.
  await expect(page).toHaveTitle(/Decant/);
  // Messages fade in, and contrast measured halfway through a fade is wrong. A scan judges the
  // settled page, so it runs with motion off.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
  const bars = page.locator("[data-bottom-bars]");
  const setBars = (visibility: string) =>
    bars.evaluateAll(
      (all, value) => all.forEach((el) => ((el as HTMLElement).style.visibility = value)),
      visibility,
    );

  await setBars("hidden");
  const content = await new AxeBuilder({ page }).withTags(RULES).analyze();
  await setBars("");
  expect(summary(content.violations)).toEqual([]);

  if (await bars.count()) {
    const chrome = await new AxeBuilder({ page })
      .include("[data-bottom-bars]")
      .withTags(RULES)
      .analyze();
    expect(summary(chrome.violations)).toEqual([]);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
}

// Sign in as a new person. No email is sent: the test puts a link's token in the database,
// the way the API would have, and then follows the link like anyone else.
export async function signIn(page: Page) {
  const token = randomBytes(32).toString("base64url");
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  await client.query(
    `INSERT INTO login_tokens (token_hash, email, created_at, expires_at)
     VALUES ($1, $2, now(), now() + interval '15 minutes')`,
    [createHash("sha256").update(token).digest("hex"), `e2e-${randomUUID()}@example.com`],
  );
  await client.end();

  await page.goto(`/sign-in/verify#token=${token}`);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Sign in" }).click();
  // The link signs you in, then sends you on to your collection. Wait for that, or the next
  // page.goto in a test can cut the redirect short.
  await expect(page).toHaveURL(/\/e2e-[^/]+\/collection$/);
  await expect(page.getByRole("button", { name: /@example\.com$/ })).toBeVisible();
}

export const title = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
