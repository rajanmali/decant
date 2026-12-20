"use client";

import Link from "next/link";
import { useState } from "react";
import { loadPage } from "@/lib/navigate";

// Edit and delete, for a perfume you added. Deleting asks first.
export default function OwnActions({ id }: { id: number }) {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false);

  async function remove() {
    setWorking(true);
    setFailed(false);
    const response = await fetch(`/api/my/perfumes/${id}`, { method: "DELETE" }).catch(() => null);
    if (response?.ok) return loadPage("/");
    setWorking(false);
    setFailed(true);
  }

  if (!asking) {
    return (
      <div className="flex gap-4">
        <Link href={`/perfumes/${id}/edit`} className="py-2 underline">
          Edit
        </Link>
        <button type="button" onClick={() => setAsking(true)} className="py-2 underline">
          Delete
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <p>Delete this perfume? This cannot be undone.</p>
      <button
        type="button"
        onClick={remove}
        disabled={working}
        className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
      >
        {working ? "Deleting…" : "Yes, delete it"}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="py-2 underline">
        Keep it
      </button>
      {failed && <p role="alert">Deleting failed. Try again.</p>}
    </div>
  );
}
