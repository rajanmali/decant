import type { ReactNode } from "react";

type Props = { on: boolean; onClick: () => void; children: ReactNode };

// A button that is either on or off. The tick means colour is not the only sign.
// Pressing squashes it flat and wide, and letting go springs it back round. That is only a
// transform, so it adds no scripts and shifts nothing around it, and reduced motion skips it.
export default function Toggle({ on, onClick, children }: Props) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`border-line rounded-full border px-4 py-2 text-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.34,1.56,.64,1)] motion-safe:active:scale-x-110 motion-safe:active:scale-y-85 motion-safe:active:duration-100 ${
        on ? "bg-foreground text-background" : "bg-surface"
      }`}
    >
      {on && <span aria-hidden="true">✓ </span>}
      {children}
    </button>
  );
}
