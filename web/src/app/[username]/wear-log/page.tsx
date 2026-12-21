import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/Skeleton";
import OwnerOnly from "@/components/OwnerOnly";
import WearHistory from "@/components/WearHistory";
import { parseSearch } from "@/lib/search";

export const metadata: Metadata = { title: "Your wear log · Decant" };

export default function WearsPage({ params, searchParams }: PageProps<"/[username]/wear-log">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Your wear log</h1>
      <Suspense fallback={<ListSkeleton />}>
        <OwnerOnly params={params}>
          {searchParams.then(({ page }) => (
            <WearHistory page={parseSearch({ page }).page} />
          ))}
        </OwnerOnly>
      </Suspense>
    </main>
  );
}
