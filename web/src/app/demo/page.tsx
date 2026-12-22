import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import StartDemo from "@/components/StartDemo";
import { currentUser } from "@/lib/api";
import { shareTags } from "@/lib/site";

export const metadata: Metadata = shareTags({
  title: "Try the Decant demo",
  description:
    "Look round a filled collection: its scent wheel, lists and wear log. No sign-up needed.",
  path: "/demo",
});

async function SignOutWarning() {
  const user = await currentUser();
  if (!user || user.is_demo) return null;
  return <p>Starting the demo signs you out of your account on this browser.</p>;
}

export default function DemoPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Try the demo</h1>
      <p>
        Look round a filled collection: its scent wheel, lists and wear log. No sign-up needed. The
        demo cannot be changed.
      </p>
      <Suspense>
        <SignOutWarning />
      </Suspense>
      <StartDemo />
    </main>
  );
}
