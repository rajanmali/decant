import type { Metadata } from "next";
import type { ReactNode } from "react";

// These pages are somebody's own collection, wear log and settings. Search engines skip them.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function UserLayout({ children }: { children: ReactNode }) {
  return children;
}
