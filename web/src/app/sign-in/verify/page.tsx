import type { Metadata } from "next";
import VerifyLink from "@/components/VerifyLink";

export const metadata: Metadata = { title: "Finish signing in · Decant" };

export default function VerifyPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col items-start gap-5 px-4 py-8">
      <h1 className="font-display font-semibold tracking-tight text-4xl">Finish signing in</h1>
      <VerifyLink />
    </main>
  );
}
