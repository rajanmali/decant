import Link from "next/link";
import type { MyWheel } from "@/lib/api";
import { CENTRE_X, GROUP_COLOURS, groupOf, placeLabels, point, WIDTH, wrap } from "@/lib/wheel";

const INNER = 26;
const OUTER = 88;
const RIM = 93;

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
      {families.map((family, index) => {
        const middle = (index + 0.5) * segment;
        const colour = GROUP_COLOURS[groupOf(family)];
        const [x, y] = point(middle, (INNER + OUTER) / 2, centreY);
        return (
          <g key={family}>
            <path
              d={slice(index * segment, (index + 1) * segment, INNER, OUTER, centreY)}
              fill={colour}
              fillOpacity={0.14}
              stroke="var(--background)"
              strokeWidth={2}
            />
            <path
              d={slice(index * segment, (index + 1) * segment, OUTER, RIM, centreY)}
              fill={colour}
              stroke="var(--background)"
              strokeWidth={2}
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
