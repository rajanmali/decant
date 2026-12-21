"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import SignOutButton from "@/components/SignOutButton";

const ITEM = "block w-full rounded-xl px-3 py-2.5 text-left hover:bg-background";

// Your name in the header opens a small panel: your pages, your profile and sign out.
// It is a button that shows and hides a list of links, which is simpler for keyboards and
// screen readers than a menu role, and Tab walks through it like any other links.
// It closes on Escape (focus goes back to the button), a press outside, tabbing away, or when
// you choose something.
export default function AccountMenu({ name, username }: { name: string; username: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useId();
  const path = usePathname();

  // Going to another page closes it. (Set during the render, not in an effect, so there is no
  // frame with the old menu open on the new page.)
  const [openedOn, setOpenedOn] = useState(path);
  if (openedOn !== path) {
    setOpenedOn(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative ml-auto min-w-0"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (open && !root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
        className="text-muted flex max-w-full items-center gap-1 py-2 underline-offset-4 hover:underline"
      >
        <span className="truncate">{name}</span>
        <svg
          viewBox="0 0 12 12"
          width="12"
          height="12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
          className={`shrink-0 transition-transform motion-reduce:transition-none ${
            open ? "rotate-180" : ""
          }`}
        >
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
        </svg>
      </button>

      {open && (
        <div
          id={panel}
          className="account-panel bg-surface border-line absolute top-full right-0 z-20 mt-1 w-56 rounded-2xl border p-1.5 shadow-lg"
        >
          <ul>
            {/* On a wide screen the header already has these three. */}
            <li className="md:hidden">
              <Link href={`/${username}/collection`} className={ITEM}>
                Collection
              </Link>
            </li>
            <li className="md:hidden">
              <Link href={`/${username}/wear-log`} className={ITEM}>
                Wear log
              </Link>
            </li>
            <li className="md:hidden">
              <Link href={`/${username}/wheel`} className={ITEM}>
                Wheel
              </Link>
            </li>
            <li>
              <Link href={`/${username}`} className={ITEM}>
                Profile
              </Link>
            </li>
            <li className="border-line mt-1 border-t pt-1">
              <SignOutButton className={ITEM} />
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
