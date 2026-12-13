// The geometry and colours of the scent wheel. Where a perfume sits is decided by the API.
import type { WheelItem } from "./api";
import type { Family } from "./families";

// Our own soft shades, one per family. All are light enough for dark text on top.
// Neighbours look alike on purpose, so family names are always written too.
export const SHADES: Record<Family, string> = {
  Floral: "#eeabc1",
  "Soft Floral": "#f6cdd8",
  "Floral Amber": "#ec9fb0",
  "Soft Amber": "#e8979b",
  Amber: "#dc8f84",
  "Woody Amber": "#e3a080",
  Woods: "#d8ab89",
  "Mossy Woods": "#b6bba2",
  "Dry Woods": "#c9b7a3",
  Aromatic: "#c2b6d2",
  Citrus: "#f7dc85",
  Water: "#a5c9e8",
  Green: "#bdd4a1",
  Fruity: "#f5b298",
};

// The family whose segment holds this angle, matching the API's own rule.
export const familyAt = (angle: number, families: Family[]) =>
  families[Math.floor(angle / (360 / families.length)) % families.length];

// The angle of a point, given how far it is right of and below the middle of the ring.
export function angleAt(right: number, down: number): number {
  const degrees = (Math.atan2(right, -down) * 180) / Math.PI;
  return Math.round(degrees + 360) % 360;
}

// The colour at any angle: a mix of the two family shades whose middles are either side.
export function shadeAt(angle: number, families: Family[]): string {
  const position = angle / (360 / families.length) - 0.5;
  const before = Math.floor(position);
  const share = position - before;
  const [from, to] = [before, before + 1].map(
    (index) => SHADES[families[(index + families.length) % families.length]],
  );
  const channel = (colour: string, at: number) => parseInt(colour.slice(at, at + 2), 16);
  const mixed = [1, 3, 5].map((at) =>
    Math.round(channel(from, at) * (1 - share) + channel(to, at) * share),
  );
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

export const WIDTH = 360;
export const CENTRE_X = WIDTH / 2;
const MIN_HEIGHT = 260;
const LABEL_HEIGHT = 26; // two lines of text
const MARGIN = 14;

// Degrees clockwise from the top.
export function point(angle: number, radius: number, centreY: number): [number, number] {
  const radians = (angle * Math.PI) / 180;
  const round = (value: number) => Math.round(value * 100) / 100;
  return [
    round(CENTRE_X + radius * Math.sin(radians)),
    round(centreY - radius * Math.cos(radians)),
  ];
}

export type Placed = { item: WheelItem; right: boolean; y: number };

// Names go in a column on whichever side of the ring the perfume is. Each wants to be
// level with its dot; where two would collide, one is pushed along.
export function placeLabels(items: WheelItem[]): { height: number; labels: Placed[] } {
  const sides = [true, false].map((right) => items.filter((item) => item.angle < 180 === right));
  const longest = Math.max(...sides.map((side) => side.length));
  const height = Math.max(MIN_HEIGHT, longest * LABEL_HEIGHT + 2 * MARGIN);

  const labels = sides.flatMap((side, index) => {
    const placed = side
      .map((item) => ({
        item,
        right: index === 0,
        y: point(item.angle, 104, height / 2)[1],
      }))
      .sort((a, b) => a.y - b.y);
    // Downwards: keep clear of the one above. Then upwards: stay inside the picture.
    let above = MARGIN - LABEL_HEIGHT;
    for (const label of placed) above = label.y = Math.max(label.y, above + LABEL_HEIGHT);
    let below = height - MARGIN + LABEL_HEIGHT;
    for (const label of [...placed].reverse())
      below = label.y = Math.min(label.y, below - LABEL_HEIGHT);
    return placed;
  });

  return { height, labels };
}

// A name on at most two short lines. The full name is in the list under the wheel.
export function wrap(name: string, width = 13): string[] {
  const lines: string[] = [];
  for (const word of name.split(/\s+/)) {
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && joined.length <= width) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  const cut = (line: string) => (line.length > width ? `${line.slice(0, width - 1)}…` : line);
  if (lines.length <= 2) return lines.map(cut);
  return [cut(lines[0]), `${lines[1].slice(0, width - 1)}…`];
}
