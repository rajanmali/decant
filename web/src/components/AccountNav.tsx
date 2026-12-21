import Link from "next/link";
import NavLinks from "@/components/NavLinks";
import SignOutButton from "@/components/SignOutButton";
import { currentUser } from "@/lib/api";

export default async function AccountNav() {
  const user = await currentUser();

  if (!user) {
    return (
      <>
        <Link href="/demo" className="ml-auto py-2 underline underline-offset-4">
          Try the demo
        </Link>
        <Link href="/sign-in" className="py-2 underline underline-offset-4">
          Sign in
        </Link>
      </>
    );
  }

  return (
    <>
      <NavLinks variant="inline" username={user.username} />
      <Link
        href={`/${user.username}`}
        className="text-muted ml-auto min-w-0 truncate py-2 underline-offset-4 hover:underline"
      >
        {user.display_name ?? user.email}
      </Link>
      <SignOutButton />
    </>
  );
}
