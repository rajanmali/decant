import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import EmailSignIn from "@/components/EmailSignIn";

export const metadata: Metadata = { title: "Sign in · Decant" };

async function GoogleProblem({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  if ((await searchParams).error !== "google") return null;
  return <p role="alert">Signing in with Google did not work. Try again, or use email.</p>;
}

// Google's four-colour "G". The words beside it say the same thing, so it is hidden from screen readers.
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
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
        className="border-foreground flex items-center justify-center gap-3 rounded-full border-[1.5px] px-5 py-2.5 text-center font-medium"
      >
        <GoogleG />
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
