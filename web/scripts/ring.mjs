// The ring mark as a string of SVG, for the scripts that draw images. It repeats the order and
// shades of src/lib/families.ts and src/lib/wheel.ts, because scripts cannot import TypeScript.
// If the shades change there, change them here and run the scripts again.
const SHADES = [
  "#eeabc1", // Floral
  "#f6cdd8", // Soft Floral
  "#ec9fb0", // Floral Amber
  "#e8979b", // Soft Amber
  "#dc8f84", // Amber
  "#e3a080", // Woody Amber
  "#d8ab89", // Woods
  "#b6bba2", // Mossy Woods
  "#c9b7a3", // Dry Woods
  "#c2b6d2", // Aromatic
  "#f7dc85", // Citrus
  "#a5c9e8", // Water
  "#bdd4a1", // Green
  "#f5b298", // Fruity
];

export function ringSvg(size, gap = "#e9efee") {
  const segment = 360 / SHADES.length;
  const at = (angle, radius) => {
    const radians = (angle * Math.PI) / 180;
    return `${(50 + radius * Math.sin(radians)).toFixed(2)} ${(50 - radius * Math.cos(radians)).toFixed(2)}`;
  };
  const paths = SHADES.map((fill, index) => {
    const from = index * segment;
    const to = (index + 1) * segment;
    return `<path fill="${fill}" stroke="${gap}" stroke-width="1.2" d="M ${at(from, 48)} A 48 48 0 0 1 ${at(to, 48)} L ${at(to, 24)} A 24 24 0 0 0 ${at(from, 24)} Z"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">${paths}</svg>`;
}
