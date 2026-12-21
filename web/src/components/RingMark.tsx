import type { CSSProperties } from "react";
import { FAMILY_GROUPS } from "@/lib/families";
import { SHADES } from "@/lib/wheel";

const FAMILIES = Object.values(FAMILY_GROUPS).flat();

type Props = { size: number; draw?: boolean; loop?: boolean };

// The 14 families as a plain ring: the brand mark, and the opening of the home page.
// It carries no data and is hidden from screen readers. With `draw` it pours in once.
export default function RingMark({ size, draw = false, loop = false }: Props) {
  const segment = 360 / FAMILIES.length;
  // Degrees clockwise from the top, around the middle of a 100 by 100 box.
  const at = (angle: number, radius: number) => {
    const radians = (angle * Math.PI) / 180;
    return `${(50 + radius * Math.sin(radians)).toFixed(2)} ${(50 - radius * Math.cos(radians)).toFixed(2)}`;
  };

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={loop ? "ring-loop" : draw ? "ring-in" : undefined}
    >
      {FAMILIES.map((family, index) => {
        const from = index * segment;
        const to = (index + 1) * segment;
        return (
          <path
            key={family}
            style={{ "--i": index } as CSSProperties}
            fill={SHADES[family]}
            stroke="var(--background)"
            strokeWidth={size > 60 ? 1.2 : 2.5}
            d={`M ${at(from, 48)} A 48 48 0 0 1 ${at(to, 48)} L ${at(to, 24)} A 24 24 0 0 0 ${at(from, 24)} Z`}
          />
        );
      })}
    </svg>
  );
}
