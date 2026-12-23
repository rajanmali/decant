"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import Loader from "@/components/Loader";
import { searchHref, withoutControls } from "@/lib/search";
import SearchButton from "./SearchButton";

const PAUSE_MS = 250; // after the last key, so one search is made per word and not per letter

// A GET form: it puts ?q= in the address, and still works without JavaScript. With JavaScript
// the list also follows what you type. The address is replaced, not added to, so back still
// leaves the page, and the old list stays up until the new one is ready.
export default function SearchForm({ q = "" }: { q?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [searching, startSearch] = useTransition();

  // Back and forward change the address under us. Follow them, but never rewrite what you
  // are in the middle of typing.
  useEffect(() => {
    if (input.current && document.activeElement !== input.current) input.current.value = q;
  }, [q]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function change(next: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const wanted = withoutControls(next).trim().slice(0, 100);
      if (wanted === q) return;
      startSearch(() => router.replace(searchHref(wanted, 1), { scroll: false }));
    }, PAUSE_MS);
  }

  return (
    <Form
      action="/"
      role="search"
      className="flex flex-col gap-2"
      onSubmit={() => clearTimeout(timer.current)}
    >
      <div className="flex items-center justify-between">
        <label htmlFor="q" className="text-sm font-medium">
          Search by perfume or house
        </label>
        {searching && <Loader size="small" label="Searching" />}
      </div>
      <div className="flex gap-2">
        <input
          ref={input}
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          onChange={(event) => change(event.target.value)}
          maxLength={100}
          autoComplete="off"
          className="border-muted bg-surface min-w-0 flex-1 rounded-xl border px-3 py-2 text-base"
        />
        <SearchButton />
      </div>
    </Form>
  );
}
