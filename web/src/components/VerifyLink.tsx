"use client";

import Link from "next/link";
import { useState } from "react";
import { loadPage } from "@/lib/navigate";

// Signing in needs this press, so a mail scanner opening the link does not use it up.
export default function VerifyLink() {
  const [working, setWorking] = useState(false);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState("");

  async function signIn() {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!token) return setProblem("This link is incomplete.");
    setWorking(true);
    setProblem("");
    const response = await fetch("/api/auth/email/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    }).catch(() => null);
    if (response?.ok) {
      setDone(true);
      return loadPage("/collection");
    }
    setWorking(false);
    setProblem(
      response?.status === 400
        ? "This link has expired or been used."
        : "Signing in failed. Try again.",
    );
  }

  if (done) return <p role="status">You are signed in. Taking you to your collection…</p>;

  return (
    <div className="flex flex-col items-start gap-4">
      <p>
        Press the button to sign in on this device. The link in your email works once, so keep this
        page open until you are in.
      </p>
      <button
        type="button"
        onClick={signIn}
        disabled={working}
        className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
      >
        {working ? "Signing in…" : "Sign in"}
      </button>
      {problem && (
        <p role="alert">
          {problem}{" "}
          <Link href="/sign-in" className="underline">
            Get a new link
          </Link>
        </p>
      )}
    </div>
  );
}
