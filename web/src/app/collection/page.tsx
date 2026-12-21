import type { Metadata } from "next";
import { Suspense } from "react";
import ToMine from "@/components/ToMine";

export const metadata: Metadata = { title: "Your collection · Decant" };

export default function CollectionPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Your collection</h1>
      <Suspense fallback={null}>
        <ToMine page="collection" wanted="collection" />
      </Suspense>
    </main>
  );
}
