import type { ReactNode } from "react";

// A titled block on your profile and settings pages, set off from the one above by a rule.
export default function PageSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-line flex flex-col gap-3 border-t pt-5">
      <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}
