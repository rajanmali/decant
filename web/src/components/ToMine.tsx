import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/api";

// The old addresses (/collection, /wears, /profile) still work: signed in, they go to the same
// page under your username. Signed out, they ask you to sign in.
export default async function ToMine({ page, wanted }: { page: string; wanted: string }) {
  const user = await currentUser();
  if (user) redirect(`/${user.username}/${page}`);
  return (
    <p>
      <Link href="/sign-in" className="underline">
        Sign in
      </Link>{" "}
      to see your {wanted}.
    </p>
  );
}
