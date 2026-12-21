"use client";

import { type FormEvent, useState } from "react";

const PROBLEMS: Record<number, string> = {
  422: "That does not look like an email address.",
  429: "Too many links requested. Wait 15 minutes, then try again.",
};
const FALLBACK = "The email could not be sent. Try again, or use Google.";

export default function EmailSignIn() {
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [problem, setProblem] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    setSending(true);
    setProblem("");
    const response = await fetch("/api/auth/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    setSending(false);
    if (response?.ok) setSentTo(email);
    else setProblem(PROBLEMS[response?.status ?? 0] ?? FALLBACK);
  }

  if (sentTo) {
    return (
      <p role="status">
        Check {sentTo} for your sign-in link. It works once, for 15 minutes.{" "}
        <button type="button" onClick={() => setSentTo("")} className="underline">
          Use a different address
        </button>
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor="email" className="text-sm font-medium">
        Email address
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        className="border-muted rounded-xl border bg-surface px-3 py-2 text-base"
      />
      <button
        type="submit"
        disabled={sending}
        className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
      >
        {sending ? "Sending…" : "Email me a sign-in link"}
      </button>
      {problem && <p role="alert">{problem}</p>}
    </form>
  );
}
