import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Collection from "@/components/Collection";
import Picks from "@/components/Picks";
import { ListSkeleton } from "@/components/Skeleton";
import type { ListName } from "@/lib/api";
import { LIST_LABELS } from "@/lib/lists";

export const metadata: Metadata = { title: "Your collection · Decant" };

export default function CollectionPage({ searchParams }: PageProps<"/collection">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Your collection</h1>
      <Suspense fallback={<ListSkeleton tabs />}>
        {searchParams.then(({ list }) => (
          // Anything unexpected in the address falls back to the first list.
          <Collection
            list={
              (Object.keys(LIST_LABELS).find((name) => name === list) as ListName | undefined) ??
              "owned"
            }
          />
        ))}
      </Suspense>
      <Suspense fallback={null}>
        <Picks />
      </Suspense>
    </main>
  );
}
