import type { Format } from "@/lib/api";

// How you own it, drawn as a vial of that size: a bottle, a decant or a sample. The format is
// always written next to it, so the drawing only adds to the words.
const SIZE: Record<Format, { w: number; h: number }> = {
  bottle: { w: 14, h: 22 },
  decant: { w: 11, h: 16 },
  sample: { w: 8, h: 11 },
};

export default function FormatMark({ format }: { format: Format }) {
  const { w, h } = SIZE[format];
  return (
    <svg
      viewBox={`0 0 ${w + 2} ${h + 4}`}
      width={w + 2}
      height={h + 4}
      aria-hidden="true"
      focusable="false"
      className="inline-block shrink-0 align-[-0.2em]"
    >
      <rect x={1 + w * 0.25} y="0.75" width={w * 0.5} height="2.5" rx="0.8" fill="currentColor" />
      <rect
        x="1"
        y="3.5"
        width={w}
        height={h}
        rx={w * 0.3}
        fill="var(--amber)"
        fillOpacity="0.55"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}
