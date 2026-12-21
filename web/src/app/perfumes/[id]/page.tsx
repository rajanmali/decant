import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Loader from "@/components/Loader";
import PerfumeDetails from "@/components/PerfumeDetails";
import { getPerfume } from "@/lib/api";

export async function generateMetadata({ params }: PageProps<"/perfumes/[id]">): Promise<Metadata> {
  const perfume = await getPerfume((await params).id);
  return { title: perfume ? `${perfume.name} by ${perfume.house} · Decant` : "Not found · Decant" };
}

export default function PerfumePage({ params }: PageProps<"/perfumes/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <Suspense fallback={<Loader label="Loading this perfume" />}>
        {params.then(({ id }) => (
          <PerfumeDetails id={id} />
        ))}
      </Suspense>
    </main>
  );
}
