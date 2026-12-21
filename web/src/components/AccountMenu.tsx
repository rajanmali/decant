"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import SignOutButton from "@/components/SignOutButton";

const ITEM = "block w-full rounded-xl px-3 py-2.5 text-left hover:bg-background";

const personIcon = (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5" />
  </svg>
);

// Your name opens a small panel: your pages, your profile and sign out.
// "header" is a button in the top bar, with the panel dropping down. "tab" is the right half of
// the phone's bottom bar, with the panel opening upwards.
// It is a button that shows and hides a list of links, which is simpler for keyboards and
// screen readers than a menu role, and Tab walks through it like any other links.
// It closes on Escape (focus goes back to the button), a press outside, tabbing away, or when
// you choose something.
export default function AccountMenu({
  name,
  username,
  variant,
}: {
  name: string;
  username: string;
  variant: "header" | "tab";
}) {
  const up = variant === "tab";
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useId();
  const path = usePathname();
  const onYourPages = path === `/${username}` || path.startsWith(`/${username}/`);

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
      className={up ? "relative" : "relative ml-auto hidden min-w-0 md:block"}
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
        className={
          up
            ? `flex w-full flex-col items-center gap-0.5 pt-2 pb-1.5 text-xs ${
                onYourPages || open ? "text-foreground font-semibold" : "text-muted"
              }`
            : `flex max-w-full items-center gap-1 py-2 underline-offset-4 hover:underline ${
                onYourPages || open ? "text-foreground" : "text-muted"
              }`
        }
      >
        {up ? (
          <span className="relative">
            {personIcon}
            {onYourPages && (
              <span
                aria-hidden="true"
                className="bg-amber absolute -top-1 -right-1 size-2 rounded-full"
              />
            )}
          </span>
        ) : null}
        <span className={up ? "max-w-[9ch] truncate" : "truncate"}>{name}</span>
        {!up && (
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
        )}
      </button>

      {open && (
        <div
          id={panel}
          style={{ transformOrigin: up ? "bottom right" : "top right" }}
          className={`account-panel bg-surface border-line absolute right-0 z-20 w-56 rounded-2xl border p-1.5 shadow-lg ${
            up ? "bottom-full mb-2" : "top-full mt-1"
          }`}
        >
          <ul>
            <li>
              <Link href={`/${username}/collection`} className={ITEM}>
                Collection
              </Link>
            </li>
            <li>
              <Link href={`/${username}/wear-log`} className={ITEM}>
                Wear log
              </Link>
            </li>
            <li>
              <Link href={`/${username}/wheel`} className={ITEM}>
                Wheel
              </Link>
            </li>
            <li>
              <Link href={`/${username}`} className={ITEM}>
                Profile
              </Link>
            </li>
            <li>
              <Link href={`/${username}/settings`} className={ITEM}>
                Settings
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
