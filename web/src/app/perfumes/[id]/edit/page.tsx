import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Loader from "@/components/Loader";
import PerfumeForm from "@/components/PerfumeForm";
import { getPerfume } from "@/lib/api";

export const metadata: Metadata = { title: "Edit perfume · Decant" };

async function EditForm({ params }: Pick<PageProps<"/perfumes/[id]/edit">, "params">) {
  const perfume = await getPerfume((await params).id);
  // Only your own can be edited. The API enforces this too.
  if (!perfume?.mine) notFound();

  return (
    <>
      <Link href={`/perfumes/${perfume.id}`} className="self-start py-1 underline">
        Back to {perfume.name}
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Edit perfume</h1>
      <PerfumeForm perfume={perfume} />
    </>
  );
}

export default function EditPage({ params }: PageProps<"/perfumes/[id]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Suspense fallback={<Loader />}>
        <EditForm params={params} />
      </Suspense>
    </main>
  );
}
