import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found · Decant",
  robots: { index: false, follow: false },
};

// Shown for any address that matches no page.
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <h1 className="font-display font-semibold tracking-tight text-4xl">Page not found</h1>
      <p>There is nothing at this address. It may have moved, or the link may be wrong.</p>
      <Link href="/" className="self-start py-1 underline">
        Search the catalogue
      </Link>
    </main>
  );
}
