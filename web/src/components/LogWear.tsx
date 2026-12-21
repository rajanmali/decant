"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import WoreToday from "@/components/WoreToday";
import type { Occasion } from "@/lib/api";
import { formatDay, localToday } from "@/lib/dates";
import { OCCASION_LABELS } from "@/lib/lists";
import { useLogWear } from "@/lib/useLogWear";

const FIELD = "border-muted rounded-xl border bg-surface px-3 py-2 text-base font-normal";

// For an earlier day, or to say what the day was.
function DatedForm({ id }: { id: number }) {
  const { log, saving, problem } = useLogWear();
  // The form only appears after a tap, so this runs in the browser and "today" is the user's.
  const [today] = useState(localToday);
  const [day, setDay] = useState(today);
  const [occasion, setOccasion] = useState("");
  const [note, setNote] = useState("");
  const [logged, setLogged] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLogged("");
    const ok = await log({
      perfume_id: id,
      worn_on: day,
      occasion: (occasion || null) as Occasion | null,
      note: note.trim() || null,
    });
    if (ok) setLogged(day);
  }

  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Day
        <input
          type="date"
          required
          min="1900-01-01"
          max={today}
          value={day}
          onChange={(event) => setDay(event.target.value)}
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Occasion
        <select
          value={occasion}
          onChange={(event) => setOccasion(event.target.value)}
          className={FIELD}
        >
          <option value="">None</option>
          {Object.entries(OCCASION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex w-full flex-col gap-1 text-sm font-medium">
        Note about the day
        <textarea
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={`${FIELD} w-full`}
        />
      </label>
      <button
        type="submit"
        disabled={saving}
        className="border-foreground rounded-full border-[1.5px] px-5 py-2.5 font-medium text-sm disabled:opacity-60"
      >
        {saving ? "Saving…" : "Log it"}
      </button>
      <p role="status" className="text-muted text-sm">
        {logged && `Logged for ${formatDay(logged)}`}
      </p>
      {problem && <p role="alert">{problem}</p>}
    </form>
  );
}

export default function LogWear({ id, logHref }: { id: number; logHref: string }) {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="wear-log" className="flex flex-col gap-3">
      <h2 id="wear-log" className="font-display font-semibold tracking-tight text-2xl">
        Wear log
      </h2>
      <WoreToday id={id} />
      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="py-2 text-sm underline"
        >
          Another day, or add detail
        </button>
        <Link href={logHref} className="py-2 text-sm underline">
          See your log
        </Link>
      </div>
      {open && <DatedForm id={id} />}
    </section>
  );
}
