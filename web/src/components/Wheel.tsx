import Link from "next/link";
import Ring, { RIM } from "@/components/Ring";
import type { MyWheel } from "@/lib/api";
import { CENTRE_X, placeLabels, point, WIDTH, wrap } from "@/lib/wheel";

// The picture. Screen readers skip it: the list below holds the same information.
export default function Wheel({ families, items }: MyWheel) {
  const { height, labels } = placeLabels(items);
  const centreY = height / 2;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      aria-hidden="true"
      className="w-full"
      data-testid="wheel"
    >
      <Ring families={families} centreY={centreY} />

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
              className="font-display font-semibold tracking-tight"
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
