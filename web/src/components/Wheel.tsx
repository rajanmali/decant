import Link from "next/link";
import type { PointerEvent } from "react";
import Ring, { RIM } from "@/components/Ring";
import type { MyWheel } from "@/lib/api";
import { angleAt, CENTRE_X, placeLabels, point, WIDTH, wrap } from "@/lib/wheel";

// While one perfume is being placed, its dot follows `angle` and the ring takes taps and drags.
// Every other name stays exactly where it is, so nothing moves while you place it.
export type Placing = { id: number; angle: number; onAngle: (angle: number) => void };

// The picture. Screen readers skip it: the list below holds the same information.
export default function Wheel({ families, items, placing }: MyWheel & { placing?: Placing }) {
  // The layout comes from where perfumes are saved, never from the live position of the one
  // being placed, so the labels and the picture's height hold still while it is dragged.
  const { height, labels } = placeLabels(items);
  const centreY = height / 2;

  function follow(event: PointerEvent<SVGSVGElement>) {
    if (!placing) return;
    const box = event.currentTarget.getBoundingClientRect();
    const scale = box.width / WIDTH;
    placing.onAngle(
      angleAt(
        (event.clientX - box.left) / scale - CENTRE_X,
        (event.clientY - box.top) / scale - centreY,
      ),
    );
  }

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      aria-hidden="true"
      className={`w-full ${placing ? "cursor-pointer touch-none select-none" : ""}`}
      data-testid="wheel"
      // Touches on the ring move the dot, so they must not scroll the page.
      onPointerDown={(event) => {
        if (!placing) return;
        event.currentTarget.setPointerCapture?.(event.pointerId); // keep the drag
        follow(event);
      }}
      onPointerMove={(event) => event.buttons > 0 && follow(event)}
    >
      <Ring families={families} centreY={centreY} />

      {labels.map(({ item, right, y }) => {
        const { perfume, angle } = item;
        // Being placed: its dot is drawn below, at the live angle, and its name waits in the panel.
        if (placing?.id === perfume.id) return null;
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

      {placing && (
        <circle
          data-testid="placing-dot"
          cx={point(placing.angle, RIM, centreY)[0]}
          cy={point(placing.angle, RIM, centreY)[1]}
          r={8}
          fill="var(--amber)"
          stroke="var(--foreground)"
          strokeWidth={2.5}
        />
      )}
    </svg>
  );
}
