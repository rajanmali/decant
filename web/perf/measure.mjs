// Lighthouse on the main pages, on a throttled phone, against a running copy of Decant.
// Prints the median of several runs and fails if a page is over budget.
//
//   npm run perf                          the live site
//   npm run perf -- http://localhost:3100  another copy
//   ONLY=/,/demo npm run perf              only some pages (the signed-in ones start /<username>)
//
// Needs Chrome. Without one installed, point CHROME_PATH at Playwright's Chromium.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.argv[2] ?? "https://decant.rajanmali.com").replace(/\/$/, "");
const RUNS = Number(process.env.RUNS ?? 5);

// The limits in docs/PERFORMANCE.md. Total blocking time stands in for Interaction to Next
// Paint, which needs a real person.
const METRICS = [
  { name: "LCP ms", audit: "largest-contentful-paint", budget: 2500 },
  { name: "CLS", audit: "cumulative-layout-shift", budget: 0.1, digits: 3 },
  { name: "TBT ms", audit: "total-blocking-time", budget: 200 },
  { name: "FCP ms", audit: "first-contentful-paint", budget: 1800 },
  { name: "Total KB", audit: "total-byte-weight", budget: 250, divide: 1024 },
  { name: "JS KB", script: true, budget: 180, divide: 1024 },
];

// The signed-in pages are measured as the demo account, which anyone can use.
const demo = await fetch(`${BASE}/api/auth/demo`, {
  method: "POST",
  headers: { origin: process.env.ORIGIN ?? BASE }, // the API refuses writes from anywhere but its own site
});
if (!demo.ok) throw new Error(`Starting the demo failed with status ${demo.status}`);
const cookie = demo.headers
  .getSetCookie()
  .map((value) => value.split(";")[0])
  .join("; ");

// The signed-in pages live under the account's username, so measure them there. The old
// addresses redirect, and the redirect would be counted in the page's time.
const me = await (await fetch(`${BASE}/api/auth/me`, { headers: { cookie } })).json();

const search = await (await fetch(`${BASE}/api/perfumes?q=sauvage`)).json();
const PAGES = [
  { path: "/" },
  { path: "/?q=sauvage" },
  { path: `/perfumes/${search.items[0].id}` },
  { path: "/demo" },
  { path: `/${me.username}/collection`, signedIn: true },
  { path: `/${me.username}/wheel`, signedIn: true },
  { path: `/${me.username}/wear-log`, signedIn: true },
].filter((page) => !process.env.ONLY || process.env.ONLY.split(",").includes(page.path));

const work = mkdtempSync(join(tmpdir(), "decant-perf-"));
const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

function lighthouse({ path, signedIn }) {
  const report = join(work, "report.json");
  const headers = join(work, "headers.json");
  writeFileSync(headers, JSON.stringify(signedIn ? { Cookie: cookie } : {}));
  // Fetched when run, so the app does not carry Lighthouse as a dependency.
  // prettier-ignore
  execFileSync("npx", [
    "--yes", "--package=node@24", "--package=lighthouse@13.8.0", "--", "lighthouse", BASE + path,
    "--only-categories=performance", "--output=json", `--output-path=${report}`,
    `--extra-headers=${headers}`, "--chrome-flags=--headless=new", "--quiet",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  const result = JSON.parse(readFileSync(report, "utf8"));
  if (result.runtimeError) throw new Error(`${path}: ${result.runtimeError.message}`);
  return result;
}

const value = (result, { audit, script, divide = 1 }) => {
  if (!script) return result.audits[audit].numericValue / divide;
  const requests = result.audits["network-requests"].details.items;
  const scripts = requests.filter((request) => request.resourceType === "Script");
  return scripts.reduce((sum, request) => sum + request.transferSize, 0) / divide;
};

const rows = [];
const over = [];
try {
  for (const page of PAGES) {
    const results = Array.from({ length: RUNS }, () => lighthouse(page));
    const row = [
      page.path,
      Math.round(median(results.map((r) => r.categories.performance.score * 100))),
    ];
    for (const metric of METRICS) {
      const middle = median(results.map((result) => value(result, metric)));
      row.push(middle.toFixed(metric.digits ?? 0));
      if (middle > metric.budget)
        over.push(`${page.path}: ${metric.name} is over ${metric.budget}`);
    }
    rows.push(row);
    console.error(`measured ${page.path}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

const header = ["Page", "Score", ...METRICS.map((metric) => metric.name)];
console.log(`\n${BASE}, median of ${RUNS} runs\n`);
for (const row of [header, header.map(() => "---"), ...rows]) console.log(`| ${row.join(" | ")} |`);
if (over.length) {
  console.log(`\nOver budget:\n${over.join("\n")}`);
  process.exitCode = 1;
}
