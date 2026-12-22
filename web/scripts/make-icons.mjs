// Draws the app icons: the ring of 14 shades on the glass colour, the brand mark in globals.css.
// Our own design. Run `node scripts/make-icons.mjs` after changing it, and commit the images.
// Needs Playwright's Chromium (`npx playwright install chromium`).
import { chromium } from "@playwright/test";
// sharp comes with Next.js, so it is not listed in package.json.
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { ringSvg } from "./ring.mjs";

const GLASS = "#e9efee";

// `scale` sets how much of the square the ring fills. A maskable icon may be cropped to a circle,
// so everything has to stay inside the middle 80%.
function svg(size, scale) {
  const ring = size * scale;
  const offset = (size - ring) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${GLASS}"/>
  <g transform="translate(${offset} ${offset})">${ringSvg(ring, GLASS).replace(/^<svg[^>]*>/, `<svg viewBox="0 0 100 100" width="${ring}" height="${ring}">`)}</g>
</svg>`;
}

const ICONS = [
  { file: "public/icons/icon-192.png", size: 192, scale: 0.8 },
  { file: "public/icons/icon-512.png", size: 512, scale: 0.8 },
  { file: "public/icons/icon-maskable-512.png", size: 512, scale: 0.6 },
  { file: "src/app/apple-icon.png", size: 180, scale: 0.8 }, // iOS rounds the corners itself
];

// An .ico file can hold PNG images, so the small sizes are drawn and packed side by side.
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2); // icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4); // planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

const browser = await chromium.launch();
const page = await browser.newPage();
async function draw(size, scale) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${svg(size, scale)}</body>`);
  return page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } });
}
for (const { file, size, scale } of ICONS) writeFileSync(file, await draw(size, scale));
const favicon = [];
for (const size of [16, 32, 48])
  favicon.push({
    size,
    // Chromium leaves the alpha channel out of a picture with no see-through parts, and Next.js
    // refuses an .ico whose images have none.
    png: await sharp(await draw(size, 0.92))
      .ensureAlpha()
      .png()
      .toBuffer(),
  });
writeFileSync("src/app/favicon.ico", ico(favicon));
writeFileSync("src/app/icon.svg", svg(64, 0.92));
await browser.close();
