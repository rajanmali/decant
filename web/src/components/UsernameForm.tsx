"use client";

import { useState } from "react";
import { loadPage } from "@/lib/navigate";

const RULE = "3 to 30 letters, numbers or hyphens, not starting or ending with a hyphen.";

// The server decides what is allowed. The input's own rules only save a round trip.
export default function UsernameForm({
  username,
  readOnly,
}: {
  username: string;
  readOnly: boolean;
}) {
  const [name, setName] = useState(username);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setProblem("");
    const response = await fetch("/api/my/account", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: name }),
    }).catch(() => null);

    if (response?.ok) {
      const saved = (await response.json()) as { username: string };
      // A full page load, so every link and tab in the header uses the new name.
      return loadPage(`/${saved.username}`);
    }
    setSaving(false);
    if (response?.status === 409) setProblem("That username is taken. Try another.");
    else if (response?.status === 422) {
      const { detail } = await response.json().catch(() => ({ detail: null }));
      setProblem(typeof detail === "string" ? `${detail}. Try another.` : `Use ${RULE}`);
    } else if (response?.status === 401) setProblem("You are signed out. Sign in again.");
    else setProblem("Saving failed. Try again.");
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-2">
      <label htmlFor="username" className="text-sm font-medium">
        Username
      </label>
      <div className="flex gap-2">
        <input
          id="username"
          name="username"
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9][A-Za-z0-9\-]{1,28}[A-Za-z0-9]"
          title={RULE}
          required
          readOnly={readOnly}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="username-hint"
          className="border-muted bg-surface min-w-0 flex-1 rounded-xl border px-3 py-2 text-base"
        />
        {!readOnly && (
          <button
            type="submit"
            disabled={saving || name.trim().toLowerCase() === username}
            className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        )}
      </div>
      <p id="username-hint" className="text-muted text-sm wrap-anywhere">
        {readOnly
          ? "The demo account cannot be renamed."
          : `Your pages are at /${name.trim().toLowerCase() || "…"}/collection, and so on. ${RULE}`}
      </p>
      {problem && <p role="alert">{problem}</p>}
    </form>
  );
}
