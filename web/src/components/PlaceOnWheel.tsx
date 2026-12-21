"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Family } from "@/lib/families";
import { familyAt } from "@/lib/wheel";

type Props = {
  id: number;
  name: string;
  angle: number;
  onAngle: (angle: number) => void;
  families: Family[];
  onClose: () => void;
};

// The controls for placing one perfume. The wheel itself is the one above: tap or drag on it to
// move the dot, or use the slider and buttons here. Both change the same angle.
export default function PlaceOnWheel({ id, name, angle, onAngle, families, onClose }: Props) {
  const router = useRouter();
  const slider = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const family = familyAt(angle, families);

  // Keyboard users land on the slider. The page has already scrolled to the wheel.
  useEffect(() => slider.current?.focus({ preventScroll: true }), []);

  const nudge = (degrees: number) => onAngle((angle + degrees + 360) % 360);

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
    <div
      role="group"
      aria-label={`Place ${name}`}
      className="bg-surface border-line flex flex-col gap-3 rounded-3xl border p-4"
    >
      <div>
        <p className="font-display text-lg font-semibold tracking-tight wrap-break-word">{name}</p>
        <p className="text-muted text-sm">{family} · tap or drag on the wheel above</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Move anticlockwise"
          onClick={() => nudge(-5)}
          className="border-muted bg-surface size-11 shrink-0 rounded-full border text-xl"
        >
          ‹
        </button>
        <input
          ref={slider}
          type="range"
          min={0}
          max={359}
          value={angle}
          onChange={(event) => onAngle(Number(event.target.value))}
          aria-label="Position around the wheel"
          aria-valuetext={`${family}, ${angle} degrees`}
          className="accent-foreground h-11 min-w-0 flex-1"
        />
        <button
          type="button"
          aria-label="Move clockwise"
          onClick={() => nudge(5)}
          className="border-muted bg-surface size-11 shrink-0 rounded-full border text-xl"
        >
          ›
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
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
