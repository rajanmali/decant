// The geometry and colours of the scent wheel. Where a perfume sits is decided by the API.
import type { WheelItem } from "./api";
import { type Family, FAMILY_GROUPS } from "./families";

// Checked for colour blindness and contrast on the page's cream. Every family is also
// named in text, so colour is never the only cue.
export const GROUP_COLOURS: Record<string, string> = {
  Floral: "#c2477c",
  Ambery: "#b87a00",
  Woody: "#8a4b12",
  Fresh: "#1c86a8",
};

export const groupOf = (family: Family) =>
  Object.keys(FAMILY_GROUPS).find((group) => FAMILY_GROUPS[group].includes(family))!;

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
