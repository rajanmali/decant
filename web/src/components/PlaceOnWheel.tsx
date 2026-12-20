"use client";

import { useRouter } from "next/navigation";
import { type PointerEvent, useState } from "react";
import Ring, { RIM } from "@/components/Ring";
import type { Family } from "@/lib/families";
import { angleAt, CENTRE_X, familyAt, point } from "@/lib/wheel";

const HALF = 104; // of the square picture: the ring and room for the dot

type Props = {
  id: number;
  name: string;
  start: number;
  families: Family[];
  onClose: () => void;
};

// A larger wheel for one perfume: tap or drag to place it, or use the slider and buttons.
export default function PlaceOnWheel({ id, name, start, families, onClose }: Props) {
  const router = useRouter();
  const [angle, setAngle] = useState(Math.round(start) % 360);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const family = familyAt(angle, families);
  const [dotX, dotY] = point(angle, RIM, HALF);

  function follow(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setAngle(
      angleAt(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2),
    );
  }

  const nudge = (degrees: number) => setAngle((angle + degrees + 360) % 360);

  // null hands the perfume back to where its own data puts it.
  async function save(value: number | null) {
    setSaving(true);
    setProblem("");
    const response = await fetch(`/api/my/perfumes/${id}/details`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ angle_override: value }),
    }).catch(() => null);
    if (response?.ok) {
      router.refresh();
      onClose();
      return;
    }
    setSaving(false);
    setProblem(
      response?.status === 401 ? "You are signed out. Sign in again." : "Saving failed. Try again.",
    );
  }

  return (
    <div role="group" aria-label={`Place ${name}`} className="flex flex-col gap-3 pb-4">
      <p className="text-muted text-sm">Tap or drag on the wheel.</p>
      {/* Touches here move the dot; they must not scroll the page. */}
      <svg
        viewBox={`${CENTRE_X - HALF} 0 ${HALF * 2} ${HALF * 2}`}
        aria-hidden="true"
        data-testid="placing-wheel"
        className="mx-auto w-full max-w-72 cursor-pointer touch-none select-none"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture?.(event.pointerId); // keep the drag
          follow(event);
        }}
        onPointerMove={(event) => event.buttons > 0 && follow(event)}
      >
        <Ring families={families} centreY={HALF} />
        <circle
          cx={dotX}
          cy={dotY}
          r={8}
          fill="var(--foreground)"
          stroke="var(--background)"
          strokeWidth={3}
        />
      </svg>

      <p className="text-center font-display font-semibold tracking-tight text-lg">{family}</p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Move anticlockwise"
          onClick={() => nudge(-5)}
          className="border-muted size-11 shrink-0 rounded-full border bg-surface text-xl"
        >
          ‹
        </button>
        <input
          type="range"
          min={0}
          max={359}
          autoFocus
          value={angle}
          onChange={(event) => setAngle(Number(event.target.value))}
          aria-label="Position around the wheel"
          aria-valuetext={`${family}, ${angle} degrees`}
          className="accent-foreground h-11 min-w-0 flex-1"
        />
        <button
          type="button"
          aria-label="Move clockwise"
          onClick={() => nudge(5)}
          className="border-muted size-11 shrink-0 rounded-full border bg-surface text-xl"
        >
          ›
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          disabled={saving}
          onClick={() => save(angle)}
          className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save position"}
        </button>
        <button type="button" onClick={onClose} className="py-2 underline">
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => save(null)}
          className="py-2 underline"
        >
          Use the default spot
        </button>
      </div>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
