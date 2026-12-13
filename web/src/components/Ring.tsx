import type { Family } from "@/lib/families";
import { point, SHADES } from "@/lib/wheel";

const INNER = 26;
export const RIM = 93;
// A slice of a ring between two angles.
function slice(from: number, to: number, inner: number, outer: number, centreY: number) {
  const at = (angle: number, radius: number) => point(angle, radius, centreY).join(" ");
  return [
    `M ${at(from, outer)}`,
    `A ${outer} ${outer} 0 0 1 ${at(to, outer)}`,
    `L ${at(to, inner)}`,
    `A ${inner} ${inner} 0 0 0 ${at(from, inner)}`,
    "Z",
  ].join(" ");
}

// The coloured ring with the family names on it, drawn inside an <svg>.
export default function Ring({ families, centreY }: { families: Family[]; centreY: number }) {
  const segment = 360 / families.length;

  return (
    <>
      {families.map((family, index) => {
        const middle = (index + 0.5) * segment;
        const [x, y] = point(middle, (INNER + RIM) / 2, centreY);
        return (
          <g key={family}>
            <path
              d={slice(index * segment, (index + 1) * segment, INNER, RIM, centreY)}
              fill={SHADES[family]}
              stroke="var(--background)"
              strokeWidth={1.5}
            />
            {/* Written outwards from the centre, turned over on the left to stay upright. */}
            <text
              transform={`rotate(${middle < 180 ? middle - 90 : middle + 90} ${x} ${y})`}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={8.5}
              fill="var(--foreground)"
            >
              {family}
            </text>
          </g>
        );
      })}
    </>
  );
}
