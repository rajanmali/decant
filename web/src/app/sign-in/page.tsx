import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import EmailSignIn from "@/components/EmailSignIn";

export const metadata: Metadata = { title: "Sign in · Decant" };

async function GoogleProblem({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  if ((await searchParams).error !== "google") return null;
  return <p role="alert">Signing in with Google did not work. Try again, or use email.</p>;
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Sign in</h1>
      <p>Sign in to keep lists of your perfumes. No password needed.</p>
      <Suspense>
        <GoogleProblem searchParams={searchParams} />
      </Suspense>
      {/* A plain link: this leaves the app for Google, so it must be a full page load. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- /api is not a page */}
      <a
        href="/api/auth/google/start"
        className="border-foreground rounded-full border-[1.5px] px-5 py-2.5 font-medium text-center"
      >
        Continue with Google
      </a>
      <p className="text-muted text-center text-sm">or</p>
      <EmailSignIn />
      <p className="text-muted text-sm">
        <Link href="/privacy" className="underline">
          What Decant stores about you
        </Link>
      </p>
    </main>
  );
}
