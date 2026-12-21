"use client";

import { useFormStatus } from "react-dom";

export default function SearchButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium"
    >
      {pending ? "Searching…" : "Search"}
    </button>
  );
}
