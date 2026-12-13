"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { WearIn } from "./api";

// Saving one wear, and what to tell the user about it.
export function useLogWear() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function log(wear: WearIn) {
    setSaving(true);
    setProblem("");
    const response = await fetch("/api/my/wears", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(wear),
    }).catch(() => null);
    setSaving(false);
    if (response?.ok) {
      router.refresh(); // so that the wear log is fetched again
      return true;
    }
    setProblem(
      response?.status === 401 ? "You are signed out. Sign in again." : "Saving failed. Try again.",
    );
    return false;
  }

  return { log, saving, problem };
}
