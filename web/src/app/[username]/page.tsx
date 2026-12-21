import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Loader from "@/components/Loader";
import PageSection from "@/components/PageSection";
import UsernameForm from "@/components/UsernameForm";
import { currentUser } from "@/lib/api";

export const metadata: Metadata = { title: "Your profile · Decant" };

const PAGES = [
  ["collection", "Collection", "What you own, want, like and have tried"],
  ["wear-log", "Wear log", "What you wore and when"],
  ["wheel", "Wheel", "Your perfumes around the 14 families"],
] as const;

async function Profile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const user = await currentUser();

  if (!user) {
    return (
      <p>
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>{" "}
        to see your profile.
      </p>
    );
  }
  if (user.username !== username) notFound();

  return (
    <>
      <p className="text-muted wrap-anywhere">{user.display_name ?? user.email}</p>

      <PageSection title="Username">
        <UsernameForm username={user.username} readOnly={user.is_demo} />
      </PageSection>

      <PageSection title="Your pages">
        <ul>
          {PAGES.map(([path, name, about]) => (
            <li key={path} className="border-line border-b last:border-b-0">
              <Link href={`/${user.username}/${path}`} className="group block py-3">
                <span className="font-display text-lg font-semibold tracking-tight group-hover:underline">
                  {name}
                </span>
                <span className="text-muted block text-sm">{about}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection title="Settings">
        <p>
          <Link href={`/${user.username}/settings`} className="underline">
            Privacy, signing out and deleting your account
          </Link>
        </p>
      </PageSection>
    </>
  );
}

export default function ProfilePage({ params }: PageProps<"/[username]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl md:max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href="/" className="self-start py-1 underline">
        Search
      </Link>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Your profile</h1>
      <Suspense fallback={<Loader label="Loading your profile" />}>
        <Profile params={params} />
      </Suspense>
    </main>
  );
}
