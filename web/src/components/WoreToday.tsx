"use client";

import { useState } from "react";
import { localToday } from "@/lib/dates";
import { useLogWear } from "@/lib/useLogWear";

// One tap logs the perfume for today. Tapping again does no harm: the day has one entry.
export default function WoreToday({ id, name }: { id: number; name?: string }) {
  const { log, saving, problem } = useLogWear();
  const [logged, setLogged] = useState(false);

  async function tap() {
    setLogged(false);
    setLogged(await log({ perfume_id: id, worn_on: localToday() }));
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={tap}
        disabled={saving}
        // In a list of these, the label has to say which perfume.
        aria-label={name && `Wore ${name} today`}
        className="border-foreground rounded-full border-[1.5px] px-5 py-2.5 font-medium text-sm disabled:opacity-60"
      >
        Wore today
      </button>
      <span role="status" className="text-muted text-sm">
        {logged && "Logged for today"}
      </span>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
