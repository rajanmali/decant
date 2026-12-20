"use client";

import { useState } from "react";
import { loadPage } from "@/lib/navigate";

// A button, not something that happens on arrival: it changes who the browser is signed in as.
export default function StartDemo() {
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  async function start() {
    setWorking(true);
    setFailed(false);
    const response = await fetch("/api/auth/demo", { method: "POST" }).catch(() => null);
    if (response?.ok) return loadPage("/profile");
    setWorking(false);
    setFailed(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={working}
        className="bg-foreground text-background self-start rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
      >
        {working ? "Starting…" : "Start the demo"}
      </button>
      {failed && <p role="alert">The demo could not be started. Try again.</p>}
    </>
  );
}
