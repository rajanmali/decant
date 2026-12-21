"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

type Props = {
  // Where this perfume stands for you, in a few words: "Owned · Decant · 4 out of 5".
  summary: string;
  readOnly: boolean;
  // The wear log and collection controls.
  children: ReactNode;
};

// The wear log and collection controls live in a sheet, so the page opens on the perfume
// itself. A line under the name says where it stands for you, and a pill floating at the bottom
// right opens the sheet from anywhere on the page. The sheet is a native dialog: it traps focus,
// closes on Escape, and hands focus back to whatever opened it.
export default function LogSheet({ summary, readOnly, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [lift, setLift] = useState(0);

  // The bottom bars (the phone's tab bar, the demo notice) stream in after the page and change
  // height, so the pill follows their top edge instead of guessing.
  useEffect(() => {
    const bars = document.querySelector("[data-bottom-bars]");
    if (!bars || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setLift(bars.getBoundingClientRect().height));
    watch.observe(bars);
    return () => watch.disconnect();
  }, []);

  const show = () => {
    dialog.current?.showModal();
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={show}
        className="bg-surface border-line flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left"
      >
        <span className="min-w-0">
          <span className="text-muted block text-sm">Your collection and wear log</span>
          <span className="block font-medium wrap-break-word">{summary}</span>
        </span>
        <span className="shrink-0 text-sm underline">Edit</span>
      </button>

      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={show}
        style={{ bottom: lift + 16 }}
        className="bg-foreground text-background fixed right-4 z-10 flex items-center gap-2 rounded-full px-5 py-3 font-medium shadow-lg"
      >
        <svg
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M8 3v10M3 8h10" />
        </svg>
        Log or collect
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="sheet-title"
        onClose={() => setOpen(false)}
        // A press on the dimmed area outside the sheet closes it.
        onClick={(event) => event.target === dialog.current && dialog.current?.close()}
        className="sheet bg-background text-foreground mt-auto mb-0 max-h-[88dvh] w-full max-w-none overflow-y-auto rounded-t-3xl p-0 md:m-auto md:max-w-lg md:rounded-3xl"
      >
        <div className="flex flex-col gap-5 px-5 pt-4 pb-8">
          <div className="flex items-center justify-between gap-3">
            <h2 id="sheet-title" className="font-display text-2xl font-semibold tracking-tight">
              Log or collect
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="border-foreground rounded-full border-[1.5px] px-4 py-1.5 text-sm font-medium"
            >
              Done
            </button>
          </div>
          {readOnly && <p className="text-muted text-sm">The demo cannot be changed.</p>}
          {children}
        </div>
      </dialog>
    </>
  );
}
