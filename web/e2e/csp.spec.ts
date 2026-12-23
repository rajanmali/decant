import { expect, test, type Page } from "@playwright/test";

// The Content-Security-Policy is enforced, so anything it blocks is a broken page. Visit the
// main pages as a visitor and in the demo, and fail on any violation the browser reports.
async function watchViolations(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __csp: string[] }).__csp = seen;
    document.addEventListener("securitypolicyviolation", (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  const logged: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) logged.push(message.text());
  });
  return async () => {
    const seen = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
    expect([...seen, ...logged]).toEqual([]);
  };
}

test("the policy blocks nothing the app needs", async ({ page }) => {
  const expectNone = await watchViolations(page);

  for (const path of ["/", "/?q=santal", "/perfumes/6", "/privacy", "/sign-in", "/demo"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectNone();
  }

  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(page.getByTestId("wheel")).toBeVisible();
  await expectNone();

  for (const path of ["/collection", "/wears", "/perfumes/6"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectNone();
  }
  await page.getByRole("button", { name: "Log or collect" }).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible();
  await expectNone();
});
