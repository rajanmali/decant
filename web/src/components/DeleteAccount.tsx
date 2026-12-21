"use client";

import { useState } from "react";
import HoldButton from "@/components/HoldButton";
import { loadPage } from "@/lib/navigate";

// Deleting cannot be undone, so it takes a tap, then holding a button.
export default function DeleteAccount() {
  const [asking, setAsking] = useState(false);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");

  async function remove() {
    setWorking(true);
    setProblem("");
    const response = await fetch("/api/my/account", { method: "DELETE" }).catch(() => null);
    // A full page load, so nothing of theirs stays on screen or in the router's cache.
    if (response?.ok) return loadPage("/");
    setWorking(false);
    setProblem(
      response?.status === 401
        ? "You are signed out. Sign in again."
        : "Deleting failed. Try again.",
    );
  }

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="border-foreground self-start rounded-full border-[1.5px] px-5 py-2.5 font-medium"
      >
        Delete my account
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <p>
        Delete your account and everything in it: your lists, ratings, notes, wear log and the
        perfumes you added? This cannot be undone.
      </p>
      <HoldButton onConfirm={remove} disabled={working}>
        {working ? "Deleting…" : "Hold to delete everything"}
      </HoldButton>
      <button type="button" onClick={() => setAsking(false)} className="py-2 underline">
        Keep my account
      </button>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
