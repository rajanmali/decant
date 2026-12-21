import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DeleteAccount from "@/components/DeleteAccount";
import Loader from "@/components/Loader";
import PageSection from "@/components/PageSection";
import SignOutButton from "@/components/SignOutButton";
import { currentUser } from "@/lib/api";

export const metadata: Metadata = { title: "Settings · Decant" };

async function Settings({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const user = await currentUser();

  if (!user) {
    return (
      <p>
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>{" "}
        to see your settings.
      </p>
    );
  }
  if (user.username !== username) notFound();

  return (
    <>
      <PageSection title="Privacy">
        <p>
          What Decant stores and who sees it is on the{" "}
          <Link href="/privacy" className="underline">
            privacy page
          </Link>
          .
        </p>
      </PageSection>

      <PageSection title="Sign out">
        <div>
          <SignOutButton />
        </div>
      </PageSection>

      <PageSection title="Delete account">
        {user.is_demo ? (
          <p>The demo account cannot be deleted.</p>
        ) : (
          <>
            <p>
              This deletes your account and everything in it: lists, wear log, wheel and any
              perfumes you added. Nothing can bring it back.
            </p>
            <DeleteAccount />
          </>
        )}
      </PageSection>
    </>
  );
}

export default function SettingsPage({ params }: PageProps<"/[username]/settings">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Settings</h1>
      <Suspense fallback={<Loader label="Loading your settings" />}>
        <Settings params={params} />
      </Suspense>
    </main>
  );
}
