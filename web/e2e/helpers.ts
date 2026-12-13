import { createHash, randomBytes, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { Client } from "pg";
import { DATABASE_URL } from "./env";

// WCAG 2.2 up to level AA, plus axe's own advice on things like landmarks and headings.
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Scan what is on screen now. Wait for it to have loaded before calling this.
export async function expectAccessible(page: Page) {
  // After a click to another page, its title can arrive just after its content.
  await expect(page).toHaveTitle(/Decant/);
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  // Only the parts needed to fix a problem, so a failure is readable.
  const problems = violations.map(({ id, help, nodes }) => ({
    rule: id,
    help,
    on: nodes.map((node) => node.target.join(" ")),
  }));
  expect(problems).toEqual([]);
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
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

export const title = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
