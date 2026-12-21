import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Gaps from "@/components/Gaps";
import Loader from "@/components/Loader";
import OwnerOnly from "@/components/OwnerOnly";
import ScentWheel from "@/components/ScentWheel";
import { getGaps, getWheel, isDemo } from "@/lib/api";

export const metadata: Metadata = { title: "Your scent wheel · Decant" };

async function YourWheel() {
  const [wheel, gaps] = await Promise.all([getWheel(), getGaps()]);

  if (!wheel) {
    return (
      <p>
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>{" "}
        to see your scent wheel.
      </p>
    );
  }

  return (
    <>
      <ScentWheel {...wheel} readOnly={await isDemo()} />
      {gaps && <Gaps {...gaps} />}
    </>
  );
}

export default function WheelPage({ params }: PageProps<"/[username]/wheel">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Your scent wheel</h1>
      <Suspense fallback={<Loader label="Loading your wheel" />}>
        <OwnerOnly params={params}>
          <YourWheel />
        </OwnerOnly>
      </Suspense>
    </main>
  );
}
