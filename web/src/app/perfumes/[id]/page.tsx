import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PerfumeDetails from "@/components/PerfumeDetails";
import { PerfumeSkeleton } from "@/components/Skeleton";
import { getPerfume } from "@/lib/api";
import { perfumeDescription, shareTags } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/perfumes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const perfume = await getPerfume(id);
  if (!perfume) return { title: "Not found · Decant", robots: { index: false } };
  return shareTags({
    title: `${perfume.name} by ${perfume.house} · Decant`,
    description: perfumeDescription(perfume),
    path: `/perfumes/${perfume.id}`,
  });
}

export default function PerfumePage({ params }: PageProps<"/perfumes/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <Suspense fallback={<PerfumeSkeleton />}>
        {params.then(({ id }) => (
          <PerfumeDetails id={id} />
        ))}
      </Suspense>
    </main>
  );
}
