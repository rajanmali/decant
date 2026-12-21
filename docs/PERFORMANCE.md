# Performance

## Budget

Each main page, on a phone with a slow connection (Lighthouse's mobile settings), median of five runs:

| Measure | Limit | Why this limit |
|---|---|---|
| Largest Contentful Paint | 2.5 s | Core Web Vitals "good" |
| Cumulative Layout Shift | 0.1 | Core Web Vitals "good" |
| Total Blocking Time | 200 ms | Lab stand-in for Interaction to Next Paint |
| First Contentful Paint | 1.8 s | "Good" |
| Total transferred | 250 KB | Room above today's size, so growth gets noticed |
| JavaScript transferred | 180 KB | The same |

## Checking it

```bash
cd web
npm run perf                              # the live site
npm run perf -- http://localhost:3100     # another copy, run as a production build
```

It needs Chrome (or `CHROME_PATH` set to Playwright's Chromium), measures the signed-in pages with the demo account, and fails if a page is over a limit. It is run by hand, not in CI, because timings on shared runners vary too much. Run it before a release that changes pages.

## Record

### 14 December 2026: first measurement (#21)

**Before**, on the live site:

| Page | Score | LCP ms | CLS | TBT ms | FCP ms | Total KB | JS KB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| / | 95 | 1663 | **0.136** | 0 | 915 | 168 | 145 |
| /?q=sauvage | 99 | 918 | 0.063 | 0 | 918 | 171 | 147 |
| /perfumes/1055 | 100 | 1662 | 0.000 | 0 | 916 | 167 | 145 |
| /demo | 100 | 915 | 0.000 | 0 | 915 | 161 | 142 |
| /collection | 79 | 1563 | **0.517** | 0 | 918 | 173 | 149 |
| /profile | 100 | 1665 | 0.000 | 0 | 915 | 178 | 150 |
| /wears | 100 | 1663 | 0.000 | 0 | 918 | 176 | 150 |

Loading was well inside the budget. Layout shift was not. Two things arrived after the page was first drawn and moved what was already there:

- the footer was drawn on screen, then pushed off it when the content arrived;
- for demo visitors, the "this is a demo" notice appeared above the page and pushed it down 57px.

The live 0.000 for `/profile` and `/wears` was a matter of timing: the same code measured 0.942 on both locally.

**Fix:** pages are at least a screen tall, so the footer starts out of view, and the demo notice is a bar over the bottom edge.

**After.** Both columns are production builds on the same laptop, so compare them with each other, not with the live table.

| Page | CLS before | CLS after | LCP ms before | LCP ms after | Score before | Score after |
| --- | --- | --- | --- | --- | --- | --- |
| / | 0.136 | 0.000 | 2011 | 1956 | 94 | 99 |
| /?q=sauvage | 0.063 | 0.000 | 755 | 754 | 99 | 100 |
| /perfumes/1055 | 0.000 | 0.000 | 2116 | 755 | 99 | 100 |
| /demo | 0.000 | 0.000 | 753 | 752 | 100 | 100 |
| /collection | 0.517 | 0.000 | 2105 | 2105 | 78 | 99 |
| /profile | 0.942 | 0.000 | 2120 | 2125 | 75 | 99 |
| /wears | 0.942 | 0.000 | 2106 | 2105 | 75 | 99 |

JavaScript (146 to 155 KB) and total size (167 to 188 KB) did not change in any way that matters.

**After release**, on the live site the same day. Compare with the first table.

| Page | Score | LCP ms | CLS | TBT ms | FCP ms | Total KB | JS KB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| / | 100 | 1668 | 0.000 | 0 | 918 | 169 | 145 |
| /?q=sauvage | 100 | 920 | 0.000 | 0 | 920 | 171 | 147 |
| /perfumes/1055 | 100 | 1662 | 0.000 | 0 | 917 | 167 | 145 |
| /demo | 100 | 915 | 0.000 | 0 | 915 | 161 | 142 |
| /collection | 100 | 1668 | 0.000 | 0 | 922 | 176 | 150 |
| /profile | 100 | 1557 | 0.000 | 0 | 914 | 175 | 149 |
| /wears | 100 | 1664 | 0.000 | 0 | 914 | 176 | 150 |

Every page is within the budget.

**Not measured:** Interaction to Next Paint needs real visitors, and the site has too few for Chrome's public field data. Total Blocking Time was 0 ms on every page.

### 21 December 2026: after the redesign (#141)

The redesign looked about 300 ms slower on the signed-in pages in a local production build. To find out why, the commit before it and the current `dev` were built side by side and measured the same way (median of 3 runs, the demo account).

| Page | LCP before | LCP now | Total KB before | Total KB now |
| --- | --- | --- | --- | --- |
| / | 2258 | 2258 | 184 | 233 |
| collection | 2256 | 906 | 196 | 240 |
| wear log | 754 | 2405 | 190 | 233 |
| wheel | 2433 | 2706 | 198 | 239 |

What the runs showed:

- The largest element is the same in both: the "this is a demo" notice at the bottom. Its own render delay is about 350 ms in both. The rest of the number comes from Lighthouse's simulation of a slow phone, which adds up the bytes and requests before the first paint.
- Pages got about 45 KB heavier, almost all of it the display font (41 KB). Scripts are within a few KB of before.
- Taking the font out entirely brought the wheel page from 2716 to 2579 ms and left the wear log at 2406. Trimming it to the characters the site uses (41 KB to 33 KB) did not help: the wear log measured 2556. Neither change was kept.
- The numbers move in steps of about 150 ms between pages and builds that differ by a few kilobytes (collection went from 2256 to 906, wear log from 754 to 2405, in opposite directions). A local run cannot tell a change this size from noise.

So there is one local page over 2.5 s (the wheel, 2706 against 2433 before), and no single cause that can be removed without changing how the site looks. The first measurement above shows the live site about 400 ms faster than the same code locally, which puts the wheel page at roughly 2.3 s there.

**To do:** measure the live site after the next release, and treat the live numbers as the check. If a live page is over 2.5 s, the next steps are to load the font only after the page has loaded, or to drop it for body text.

The perf script now measures each signed-in page at its address under the account's username (the old addresses redirect, and the redirect was being counted), can measure just some pages with `ONLY=/,/demo/wheel`, and takes `ORIGIN` for a copy served on a port other than the API's own site.

### 21 December 2026: the live site after v0.4.0 (#141)

Measured on the live site after the release (median of 5 runs, the demo account).

| Page | Score | LCP ms | CLS | TBT ms | FCP ms | Total KB | JS KB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| / | 99 | 1967 | 0.000 | 0 | 918 | 218 | 148 |
| search | 100 | 918 | 0.000 | 0 | 918 | 218 | 148 |
| a perfume | 99 | 1961 | 0.000 | 0 | 914 | 216 | 148 |
| /demo | 100 | 914 | 0.000 | 0 | 914 | 209 | 145 |
| collection | 99 | 2109 | 0.000 | 0 | 1067 | 223 | 149 |
| wheel | 99 | 2120 | 0.000 | 0 | 1071 | 223 | 152 |
| wear log | 99 | 1962 | 0.000 | 0 | 916 | 218 | 148 |

Every page is within the budget. The slowest is 2120 ms against 2500 ms, and the wheel page that was over locally is at 2.1 s live. The redesign's extra weight (about 25 KB per page against the 2.5 s limit) is not a problem, so the font stays as it is.
