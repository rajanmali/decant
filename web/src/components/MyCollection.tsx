"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useRef, useState } from "react";
import type { Format, ListName, MyDetails, Occasion } from "@/lib/api";
import { FORMAT_LABELS, LIST_LABELS, OCCASION_LABELS } from "@/lib/lists";

type Change = Partial<Pick<MyDetails, "format" | "rating" | "note" | "occasions">>;

// A button that is either on or off. The tick means colour is not the only sign.
function Toggle({ on, onClick, children }: ToggleProps) {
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

type ToggleProps = { on: boolean; onClick: () => void; children: ReactNode };

// The lists, bottle or sample, occasions, rating and note for one perfume. Each tap saves straight away.
export default function MyCollection({ id, saved }: { id: number; saved: MyDetails }) {
  const router = useRouter();
  const [mine, setMine] = useState(saved);
  const [note, setNote] = useState(saved.note ?? "");
  const [problem, setProblem] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  // One save at a time, so that two quick taps cannot finish in the wrong order.
  const busy = useRef(false);

  async function send(path: string, method: string, body?: Change) {
    if (busy.current) return false;
    busy.current = true;
    setProblem("");
    const response = await fetch(path, {
      method,
      headers: body && { "content-type": "application/json" },
      body: body && JSON.stringify(body),
    }).catch(() => null);
    busy.current = false;
    if (response?.ok) {
      router.refresh(); // so that pages showing the old values are fetched again
      return true;
    }
    setProblem(
      response?.status === 401 ? "You are signed out. Sign in again." : "Saving failed. Try again.",
    );
    return false;
  }

  async function toggleList(list: ListName) {
    const on = mine.lists.includes(list);
    if (await send(`/api/my/lists/${list}/${id}`, on ? "DELETE" : "PUT")) {
      const lists = on ? mine.lists.filter((other) => other !== list) : [...mine.lists, list];
      setMine((current) => ({ ...current, lists }));
    }
  }

  async function change(changes: Change) {
    const ok = await send(`/api/my/perfumes/${id}/details`, "PATCH", changes);
    if (ok) setMine((current) => ({ ...current, ...changes }));
    return ok;
  }

  // The API takes the whole set, so send what it should be after this tap.
  function toggleOccasion(occasion: Occasion) {
    const occasions = mine.occasions.includes(occasion)
      ? mine.occasions.filter((other) => other !== occasion)
      : [...mine.occasions, occasion];
    return change({ occasions });
  }

  async function saveNote(event: FormEvent) {
    event.preventDefault();
    setSavingNote(true);
    setNoteSaved(await change({ note: note.trim() || null }));
    setSavingNote(false);
  }

  return (
    <section aria-labelledby="my-collection" className="flex flex-col gap-4">
      <h2 id="my-collection" className="font-serif text-2xl">
        Your collection
      </h2>

      <div role="group" aria-label="Lists" className="flex flex-wrap gap-2">
        {(Object.keys(LIST_LABELS) as ListName[]).map((list) => (
          <Toggle key={list} on={mine.lists.includes(list)} onClick={() => toggleList(list)}>
            {LIST_LABELS[list]}
          </Toggle>
        ))}
      </div>

      {mine.lists.includes("owned") && (
        <div role="group" aria-label="What you own" className="flex flex-wrap items-center gap-2">
          <span className="text-muted w-20 text-sm">You own a</span>
          {(Object.keys(FORMAT_LABELS) as Format[]).map((format) => (
            <Toggle
              key={format}
              on={mine.format === format}
              onClick={() => change({ format: mine.format === format ? null : format })}
            >
              {FORMAT_LABELS[format]}
            </Toggle>
          ))}
        </div>
      )}

      <div role="group" aria-label="Occasions" className="flex flex-wrap items-center gap-2">
        <span className="text-muted w-20 text-sm">Good for</span>
        {(Object.keys(OCCASION_LABELS) as Occasion[]).map((occasion) => (
          <Toggle
            key={occasion}
            on={mine.occasions.includes(occasion)}
            onClick={() => toggleOccasion(occasion)}
          >
            {OCCASION_LABELS[occasion]}
          </Toggle>
        ))}
      </div>

      <div role="group" aria-label="Your rating" className="flex items-center">
        <span className="text-muted w-22 text-sm">Rating</span>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={`${value} out of 5`}
            aria-pressed={mine.rating === value}
            // Tapping the current rating again removes it.
            onClick={() => change({ rating: mine.rating === value ? null : value })}
            className="size-11 text-2xl"
          >
            {value <= (mine.rating ?? 0) ? "★" : "☆"}
          </button>
        ))}
      </div>

      <form onSubmit={saveNote} className="flex flex-col items-start gap-2">
        <label className="flex w-full flex-col gap-1 text-sm font-medium">
          Your note
          <textarea
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setNoteSaved(false);
            }}
            className="border-line w-full rounded-md border bg-white px-3 py-2 text-base font-normal"
          />
        </label>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={savingNote}
            className="border-foreground rounded-md border px-4 py-2 text-sm disabled:opacity-60"
          >
            {savingNote ? "Saving…" : "Save note"}
          </button>
          <span role="status" className="text-muted text-sm">
            {noteSaved && "Note saved"}
          </span>
        </div>
      </form>

      {problem && <p role="alert">{problem}</p>}
    </section>
  );
}
