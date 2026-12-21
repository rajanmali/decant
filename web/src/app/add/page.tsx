import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Loader from "@/components/Loader";
import PerfumeForm from "@/components/PerfumeForm";
import { currentUser } from "@/lib/api";

export const metadata: Metadata = { title: "Add a perfume · Decant" };

async function AddForm() {
  const user = await currentUser();
  if (user?.is_demo) return <p>The demo cannot add perfumes.</p>;
  if (user) return <PerfumeForm />;
  return (
    <p>
      <Link href="/sign-in" className="underline">
        Sign in
      </Link>{" "}
      to add a perfume of your own.
    </p>
  );
}

export default function AddPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Add a perfume</h1>
      <p>For anything the catalogue is missing. Only you will see it.</p>
      <Suspense fallback={<Loader />}>
        <AddForm />
      </Suspense>
    </main>
  );
}
