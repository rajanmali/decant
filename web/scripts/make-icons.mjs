// Draws the app icons: a serif "D" in a ring, cream on dark ink, the colours in globals.css.
// Our own design. Run `node scripts/make-icons.mjs` after changing it, and commit the images.
// Needs Playwright's Chromium (`npx playwright install chromium`).
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

const INK = "#26221c";
const CREAM = "#f8f3e8";

// `scale` shrinks the drawing. A maskable icon may be cropped to a circle, so everything has
// to stay inside the middle 80%.
function svg(size, scale) {
  const c = size / 2;
  const r = size * 0.36 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${INK}"/>
  <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${CREAM}" stroke-width="${size * 0.025 * scale}"/>
  <text x="${c}" y="${c}" text-anchor="middle" dominant-baseline="central"
    font-family="Georgia, 'Times New Roman', serif" font-size="${size * 0.46 * scale}" fill="${CREAM}">D</text>
</svg>`;
}

const ICONS = [
  { file: "public/icons/icon-192.png", size: 192, scale: 1 },
  { file: "public/icons/icon-512.png", size: 512, scale: 1 },
  { file: "public/icons/icon-maskable-512.png", size: 512, scale: 0.8 },
  { file: "src/app/apple-icon.png", size: 180, scale: 0.9 }, // iOS rounds the corners itself
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, scale } of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${svg(size, scale)}</body>`);
  writeFileSync(file, await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } }));
}
writeFileSync("src/app/icon.svg", svg(64, 1));
await browser.close();
