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
