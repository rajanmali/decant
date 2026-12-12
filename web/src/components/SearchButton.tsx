"use client";

import { useFormStatus } from "react-dom";

export default function SearchButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="bg-foreground text-background rounded-md px-4 py-2">
      {pending ? "Searching…" : "Search"}
    </button>
  );
}
