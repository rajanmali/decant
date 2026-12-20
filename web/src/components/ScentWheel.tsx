"use client";

import Link from "next/link";
import { useState } from "react";
import FamilyBreakdown from "@/components/FamilyBreakdown";
import PlaceOnWheel from "@/components/PlaceOnWheel";
import Toggle from "@/components/Toggle";
import Wheel from "@/components/Wheel";
import type { ListName, MyWheel } from "@/lib/api";
import { FAMILY_GROUPS } from "@/lib/families";
import { LIST_LABELS } from "@/lib/lists";
import { SHADES } from "@/lib/wheel";

// One family's shade, or a stripe for each of several.
function Swatch({ families }: { families: (keyof typeof SHADES)[] }) {
  const width = 100 / families.length;
  const stripes = families.map(
    (family, index) => `${SHADES[family]} ${index * width}% ${(index + 1) * width}%`,
  );
  return (
    <span
      aria-hidden="true"
      className="border-line inline-block size-3 shrink-0 rounded-sm border"
      style={{ background: `linear-gradient(90deg, ${stripes.join(", ")})` }}
    />
  );
}

// The wheel, the choice of lists to show on it, and the same perfumes as a list.
export default function ScentWheel({
  families,
  items,
  readOnly,
}: MyWheel & { readOnly?: boolean }) {
  const [lists, setLists] = useState<ListName[]>(["owned"]);
  // Which perfume is being moved, and which "Move" button to give the focus back to.
  const [moving, setMoving] = useState<number | null>(null);
  const [moved, setMoved] = useState<number | null>(null);
  const shown = items.filter((item) => item.lists.some((list) => lists.includes(list)));

  function toggle(list: ListName) {
    setLists((on) => (on.includes(list) ? on.filter((other) => other !== list) : [...on, list]));
  }

  return (
    <>
      <div role="group" aria-label="Lists to show" className="flex flex-wrap gap-2">
        {(Object.keys(LIST_LABELS) as ListName[]).map((list) => (
          <Toggle key={list} on={lists.includes(list)} onClick={() => toggle(list)}>
            {LIST_LABELS[list]} {items.filter((item) => item.lists.includes(list)).length}
          </Toggle>
        ))}
      </div>

      <Wheel families={families} items={shown} />

      <ul aria-label="Family groups" className="flex justify-center gap-4 text-sm">
        {Object.keys(FAMILY_GROUPS).map((group) => (
          <li key={group} className="flex items-center gap-1.5">
            <Swatch families={FAMILY_GROUPS[group]} />
            {group}
          </li>
        ))}
      </ul>

      {shown.length === 0 && (
        <p role="status">
          Nothing to place on the lists shown.{" "}
          <Link href="/" className="underline">
            Search for a perfume
          </Link>{" "}
          to add one.
        </p>
      )}

      <FamilyBreakdown families={families} items={shown} />

      {/* In ring order, so the list reads the way the wheel does. */}
      {families.map((family) => {
        const here = shown.filter((item) => item.family === family);
        if (here.length === 0) return null;
        return (
          <section key={family} aria-label={family}>
            <h2 className="flex items-center gap-2 font-display font-semibold tracking-tight text-xl">
              <Swatch families={[family]} />
              {family}
            </h2>
            <ul>
              {here.map(({ perfume, wheel_secondary_family, lists: on, angle }) => (
                <li key={perfume.id} className="border-line border-b">
                  <Link href={`/perfumes/${perfume.id}`} className="group block py-3">
                    <span className="font-display font-semibold tracking-tight text-lg wrap-break-word group-hover:underline">
                      {perfume.name}
                    </span>
                    <span className="text-muted block text-sm">
                      {[
                        perfume.house,
                        wheel_secondary_family && `Leans ${wheel_secondary_family}`,
                        on.map((list) => LIST_LABELS[list]).join(", "),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                  {readOnly ? null : moving === perfume.id ? (
                    <PlaceOnWheel
                      id={perfume.id}
                      name={perfume.name}
                      start={angle}
                      families={families}
                      onClose={() => {
                        setMoving(null);
                        setMoved(perfume.id);
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      autoFocus={moved === perfume.id}
                      aria-label={`Move ${perfume.name} on the wheel`}
                      onClick={() => setMoving(perfume.id)}
                      className="mb-3 py-1 text-sm underline"
                    >
                      Move on wheel
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <p className="text-muted text-xs">
        Family names follow Michael Edwards&apos; Fragrance Wheel. Decant is not affiliated.
      </p>
    </>
  );
}
