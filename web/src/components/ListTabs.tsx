"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import type { ListName } from "@/lib/api";
import { LIST_LABELS } from "@/lib/lists";

type Props = { active: ListName; counts: Record<ListName, number> };
type Place = { left: number; right: number; toTheRight: boolean };

const LISTS = Object.keys(LIST_LABELS) as ListName[];
const FRONT_MS = 180; // the edge it moves towards
const BACK_MS = 320; // the edge it leaves, which catches up

// The list tabs. They are plain links, so the address, back button and keyboard work as before.
// The line under the chosen tab is one bar that glides there: its front edge moves first and
// the back edge follows. Until the bar has been measured (and when scripts are off) the chosen
// tab draws its own line, so it never shows nothing.
export default function ListTabs({ active, counts }: Props) {
  const base = usePathname(); // /<username>/collection
  const nav = useRef<HTMLElement>(null);
  const links = useRef<Partial<Record<ListName, HTMLAnchorElement | null>>>({});
  const [place, setPlace] = useState<Place | null>(null);

  useLayoutEffect(() => {
    function measure() {
      const link = links.current[active];
      const bar = nav.current;
      if (!link || !bar) return;
      const left = link.offsetLeft;
      const right = bar.clientWidth - (left + link.offsetWidth);
      setPlace((before) =>
        before && before.left === left && before.right === right
          ? before
          : { left, right, toTheRight: left > (before?.left ?? left) },
      );
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active, counts]);

  const front = `${FRONT_MS}ms`;
  const back = `${BACK_MS}ms`;

  return (
    <nav
      ref={nav}
      aria-label="Your lists"
      className="border-line relative flex justify-between border-b text-sm"
    >
      {LISTS.map((name) => (
        <Link
          key={name}
          ref={(element) => {
            links.current[name] = element;
          }}
          href={`${base}?list=${name}`}
          aria-current={name === active ? "page" : undefined}
          className={`border-b-2 border-transparent py-2 aria-[current=page]:font-semibold ${
            place ? "" : "aria-[current=page]:border-foreground"
          }`}
        >
          {LIST_LABELS[name]} {counts[name]}
        </Link>
      ))}
      {place && (
        <span
          aria-hidden="true"
          className="bg-foreground motion-reduce:transition-none pointer-events-none absolute -bottom-px h-0.5"
          style={{
            left: place.left,
            right: place.right,
            transition: `left ${place.toTheRight ? back : front} ease-out, right ${
              place.toTheRight ? front : back
            } ease-out`,
          }}
        />
      )}
    </nav>
  );
}
