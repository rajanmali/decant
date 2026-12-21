"use client";

import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from "react";

type Props = {
  onConfirm: () => void;
  children: ReactNode;
  disabled?: boolean;
  ms?: number;
};

// A button that only acts once it has been held for `ms`. A fill grows while you hold and
// drains back if you let go early. The fill is only for show: the timer decides, so it works
// the same with reduced motion, where the fill is left out and the words say to keep holding.
export default function HoldButton({ onConfirm, children, disabled, ms = 1200 }: Props) {
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const helpId = useId();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    if (disabled || timer.current) return;
    setHolding(true);
    setHint(false);
    timer.current = setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      onConfirm();
    }, ms);
  }

  function stop() {
    if (timer.current) setHint(true); // let go early
    clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  }

  return (
    <>
      <button
        data-hold
        type="button"
        disabled={disabled}
        aria-describedby={helpId}
        onPointerDown={(event) => {
          if (!(event.button > 0)) start(); // not a right or middle click
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault(); // no click from the key itself: only a long press counts
          if (!event.repeat) start();
        }}
        onKeyUp={stop}
        onBlur={stop}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          // A click that came from neither a pointer nor our key handling is a screen reader's
          // "activate", which cannot hold. They have already answered the question above.
          if (event.detail === 0) onConfirm();
          else setHint(true);
        }}
        className="bg-foreground text-background relative cursor-pointer touch-manipulation overflow-hidden rounded-full px-5 py-2.5 font-medium [-webkit-touch-callout:none] select-none disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className={`bg-background/25 absolute inset-0 origin-left motion-reduce:hidden ${
            holding
              ? "scale-x-100 transition-transform duration-(--hold-ms) ease-linear"
              : "scale-x-0 transition-transform duration-300 ease-out"
          }`}
          style={{ "--hold-ms": `${ms}ms` } as CSSProperties}
        />
        <span className="relative">{children}</span>
      </button>
      <p id={helpId} role="status" className="text-muted text-sm">
        {holding
          ? "Keep holding…"
          : hint
            ? "Press and hold the button to confirm."
            : "Press and hold to confirm."}
      </p>
    </>
  );
}
