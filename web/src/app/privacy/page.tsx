import type { Metadata } from "next";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import DeleteAccount from "@/components/DeleteAccount";
import Loader from "@/components/Loader";
import { currentUser } from "@/lib/api";

export const metadata: Metadata = { title: "Privacy · Decant" };

// This page describes what the code does. Change it when what is stored or shared changes.

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display font-semibold tracking-tight text-2xl">{title}</h2>
      {children}
    </section>
  );
}

async function YourAccount() {
  const user = await currentUser();
  if (user?.is_demo) return <p>The demo account cannot be deleted.</p>;
  if (user) return <DeleteAccount />;
  return (
    <p>
      <Link href="/sign-in" className="underline">
        Sign in
      </Link>{" "}
      to delete your account.
    </p>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-6 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display font-semibold tracking-tight text-4xl">Privacy</h1>
      <p>
        Decant keeps what it needs to remember your perfumes, and nothing else. There are no adverts
        and no tracking, and your data is not sold.
      </p>

      <Section title="What is stored">
        <ul className="list-disc pl-5">
          <li>Your email address, and your name if you sign in with Google.</li>
          <li>
            What you enter: lists, bottle or sample, occasions, ratings, notes, wheel positions,
            your wear log and any perfumes you add.
          </li>
          <li>There is no password.</li>
        </ul>
        <p>
          Only you can see any of this through the app. Note names, such as “bergamot”, are shared
          between all perfumes, but nothing says who typed one.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          One keeps you signed in, for up to 30 days. Signing in with Google uses a second one for
          up to 10 minutes. Neither is used to follow you.
        </p>
      </Section>

      <Section title="Other services">
        <ul className="list-disc pl-5">
          <li>
            Decant runs on Amazon Web Services in Sydney, which holds the database and its backups.
          </li>
          <li>Sign-in emails are sent by Resend, which receives your email address.</li>
          <li>
            If something breaks, Sentry receives a report of where in the code it happened. It is
            not sent what you typed or who you are.
          </li>
          <li>If you choose Google, Google tells Decant your email address and name.</li>
        </ul>
        <p>Server logs record requests, which can include what you searched for.</p>
      </Section>

      <Section title="Deleting your data">
        <p>
          Deleting your account removes everything listed under “What is stored”, straight away. A
          note name you typed stays only if another perfume uses it.
        </p>
        <p>
          The database is backed up every night. Each backup is kept for 14 days, so deleted data
          can remain in backups for that long.
        </p>
        <Suspense fallback={<Loader />}>
          <YourAccount />
        </Suspense>
      </Section>

      <Section title="Questions">
        <p>
          <a href="https://github.com/rajanmali/decant/issues" className="underline">
            Open an issue on GitHub
          </a>
          . Issues are public, so leave out personal details.
        </p>
      </Section>
    </main>
  );
}
