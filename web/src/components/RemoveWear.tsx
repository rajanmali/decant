"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Removes one entry from the log. Asks first, as a stray tap would lose the note.
export default function RemoveWear({ id, name }: { id: number; name: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    setWorking(true);
    setFailed(false);
    const response = await fetch(`/api/my/wears/${id}`, { method: "DELETE" }).catch(() => null);
    // Not found means it has already gone, which is what was wanted.
    if (response?.ok || response?.status === 404) return router.refresh();
    setWorking(false);
    setFailed(true);
  }

  if (!asking) {
    return (
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={() => setAsking(true)}
        className="text-muted py-2 text-sm underline"
      >
        Remove
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <button
        type="button"
        onClick={remove}
        disabled={working}
        className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
      >
        {working ? "Removing…" : "Yes, remove it"}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="py-2 underline">
        Keep it
      </button>
      {failed && <p role="alert">Removing failed. Try again.</p>}
    </div>
  );
}
