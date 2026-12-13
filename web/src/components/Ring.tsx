import type { Family } from "@/lib/families";
import { point, shadeAt } from "@/lib/wheel";

const INNER = 26;
export const RIM = 93;
// SVG has no gradient that runs round a ring, so it is drawn as many thin slices.
const SLICES = 140;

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
      {Array.from({ length: SLICES }, (_, index) => {
        const width = 360 / SLICES;
        const from = index * width;
        return (
          <path
            key={index}
            // A little wider than its share, so that no hairline shows between slices.
            d={slice(from, from + width + 0.4, INNER, RIM, centreY)}
            fill={shadeAt(from + width / 2, families)}
          />
        );
      })}

      {families.map((family, index) => {
        const middle = (index + 0.5) * segment;
        const [x, y] = point(middle, (INNER + RIM) / 2, centreY);
        const [innerX, innerY] = point(index * segment, INNER, centreY);
        const [outerX, outerY] = point(index * segment, RIM, centreY);
        return (
          <g key={family}>
            {/* A faint line where one family ends and the next begins. */}
            <line
              x1={innerX}
              y1={innerY}
              x2={outerX}
              y2={outerY}
              stroke="var(--background)"
              strokeOpacity={0.7}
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
