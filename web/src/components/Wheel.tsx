import Link from "next/link";
import type { MyWheel } from "@/lib/api";
import { CENTRE_X, placeLabels, point, shadeAt, WIDTH, wrap } from "@/lib/wheel";

const INNER = 26;
const RIM = 93;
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

// The picture. Screen readers skip it: the list below holds the same information.
export default function Wheel({ families, items }: MyWheel) {
  const { height, labels } = placeLabels(items);
  const centreY = height / 2;
  const segment = 360 / families.length;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      aria-hidden="true"
      className="w-full"
      data-testid="wheel"
    >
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

      {labels.map(({ item, right, y }) => {
        const { perfume, angle } = item;
        const side = right ? 1 : -1;
        const [dotX, dotY] = point(angle, RIM, centreY);
        const lines = wrap(perfume.name);
        return (
          // Not reachable by keyboard: the same link is in the list below.
          <Link key={perfume.id} href={`/perfumes/${perfume.id}`} tabIndex={-1}>
            <title>{`${perfume.name}, ${perfume.house}`}</title>
            <polyline
              points={[
                [dotX, dotY],
                point(angle, RIM + 6, centreY),
                [CENTRE_X + side * 102, y],
              ].join(" ")}
              fill="none"
              stroke="var(--muted)"
              strokeWidth={0.75}
            />
            <circle
              cx={dotX}
              cy={dotY}
              r={4.5}
              fill="var(--foreground)"
              stroke="var(--background)"
              strokeWidth={2}
            />
            <text
              x={CENTRE_X + side * 105}
              y={lines.length > 1 ? y - 2 : y + 3.5}
              textAnchor={right ? "start" : "end"}
              fontSize={10}
              className="font-serif"
              fill="var(--foreground)"
            >
              {lines.map((line, index) => (
                <tspan key={index} x={CENTRE_X + side * 105} dy={index ? 11 : 0}>
                  {line}
                </tspan>
              ))}
            </text>
          </Link>
        );
      })}
    </svg>
  );
}
