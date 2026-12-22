// Draws the picture shown when a link to Decant is shared: the ring, the name and one line, in
// the glass and ink colours of globals.css. Our own design, with no photos.
// Run `node scripts/make-share-image.mjs` after changing it, and commit the images.
// Needs Playwright's Chromium (`npx playwright install chromium`).
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { ringSvg } from "./ring.mjs";

const font = readFileSync("src/app/fonts/BricolageGrotesque-latin.woff2").toString("base64");

const html = `<style>
  @font-face { font-family: Bricolage; font-weight: 200 800; src: url(data:font/woff2;base64,${font}); }
  body { margin: 0; width: 1200px; height: 630px; background: #e9efee; color: #1d2b57;
    font-family: Bricolage, sans-serif; display: flex; align-items: center; padding: 0 90px;
    box-sizing: border-box; justify-content: space-between; }
  h1 { margin: 0; font-size: 150px; font-weight: 600; letter-spacing: -3px; line-height: 1; }
  p { margin: 24px 0 0; font-size: 44px; line-height: 1.25; color: #566175; max-width: 560px; }
  small { display: block; margin-top: 48px; font-size: 30px; color: #1d2b57; }
</style>
<div>
  <h1>Decant</h1>
  <p>Your fragrance collection and scent wheel</p>
  <small>decant.rajanmali.com</small>
</div>
${ringSvg(430)}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const image = await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();

// Next.js adds the tags for these file names to every page.
writeFileSync("src/app/opengraph-image.png", image);
writeFileSync("src/app/twitter-image.png", image);
const alt =
  "Decant: your fragrance collection and scent wheel, with the ring of 14 scent families.";
writeFileSync("src/app/opengraph-image.alt.txt", alt + "\n");
writeFileSync("src/app/twitter-image.alt.txt", alt + "\n");
