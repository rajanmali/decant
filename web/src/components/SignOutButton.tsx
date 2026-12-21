"use client";

import { useState } from "react";
import { loadPage } from "@/lib/navigate";

export default function SignOutButton({
  className = "shrink-0 py-2 underline",
}: {
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  async function signOut() {
    const response = await fetch("/api/auth/signout", { method: "POST" }).catch(() => null);
    if (response?.ok) loadPage("/");
    else setFailed(true);
  }

  return (
    <button type="button" onClick={signOut} className={className}>
      {failed ? "Sign out failed, try again" : "Sign out"}
    </button>
  );
}
