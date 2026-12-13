// Browser tests: the built web app, a real API and a real PostgreSQL.
// Locally, start the database first: docker compose up -d db
import { defineConfig, devices } from "@playwright/test";
import { API_URL, DATABASE_URL, WEB_URL } from "./e2e/env";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: WEB_URL, trace: "retain-on-failure" },
  // Phone first, as the app is designed, then a desktop window.
  projects: [
    { name: "phone", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } } },
    { name: "desktop", use: devices["Desktop Chrome"] },
  ],
  webServer: [
    {
      command: [
        "node e2e/create-db.ts",
        "cd ../api",
        "uv run alembic upgrade head",
        "uv run python -m app.importer",
        "uv run python -m app.demo",
        "exec uv run uvicorn app.main:app --port 8100",
      ].join(" && "),
      url: `${API_URL}/api/health`,
      env: {
        DATABASE_URL: DATABASE_URL.replace("postgresql:", "postgresql+psycopg:"),
        APP_URL: WEB_URL,
        RESEND_API_KEY: "", // never send real email from a test
      },
    },
    {
      command: "npm run build && npm run start -- --port 3100",
      url: `${WEB_URL}/privacy`,
      env: { API_URL },
      timeout: 180_000,
    },
  ],
});
