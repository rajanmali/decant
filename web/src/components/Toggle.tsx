import type { ReactNode } from "react";

type Props = { on: boolean; onClick: () => void; children: ReactNode };

// A button that is either on or off. The tick means colour is not the only sign.
export default function Toggle({ on, onClick, children }: Props) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`border-line rounded-full border px-4 py-2 text-sm ${
        on ? "bg-foreground text-background" : "bg-white"
      }`}
    >
      {on && <span aria-hidden="true">✓ </span>}
      {children}
    </button>
  );
}
